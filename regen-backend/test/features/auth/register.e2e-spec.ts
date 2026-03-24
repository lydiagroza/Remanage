import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '.prisma/client';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../helpers/database-cleanup.helper';

describe('Auth Register Endpoint (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
  
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    await cleanupDatabase(prisma);
  });

  afterEach(async () => {
    if (prisma) {
      await cleanupDatabase(prisma);
    }
  });

  afterAll(async () => {
    if (prisma) {
      await cleanupDatabase(prisma);
    }

    if (app) {
      await app.close();
    }
  });

  it('creates user in database with existing workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Acme Workspace' },
    });
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'John.Doe@Example.com ',
        password: 'secret123',
        firstName: 'John',
        lastName: 'Doe',
        avatar: null,
        workspaceName: 'Acme Workspace',
      })
      .expect(201);

    expect(response.body).toHaveProperty('jwt');
    expect(typeof response.body.jwt).toBe('string');

    const createdUser = await prisma.user.findUnique({
      where: { email: 'john.doe@example.com' },
    });
    const workspaceCountAfterRegister = await prisma.workspace.count();
    const userCountAfterRegister = await prisma.user.count();

    expect(createdUser).not.toBeNull();
    expect(createdUser?.workspaceId).toBe(workspace.id);
    expect(createdUser?.firstName).toBe('John');
    expect(createdUser?.lastName).toBe('Doe');
    expect(createdUser?.role).toBe(UserRole.USER);
    expect(createdUser?.password).not.toBe('secret123');
    expect(createdUser?.password).toContain(':');
    expect(workspaceCountAfterRegister).toBe(initialWorkspaceCount);
    expect(userCountAfterRegister).toBe(initialUserCount + 1);
  });

  it('creates missing workspace and user in one register flow', async () => {
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'new.user@example.com',
        password: 'secret123',
        firstName: 'New',
        lastName: 'User',
        avatar: null,
        workspaceName: 'Brand New Workspace',
      })
      .expect(201);

    const createdWorkspace = await prisma.workspace.findFirst({
      where: { name: 'Brand New Workspace' },
    });
    const workspaceCountAfterRegister = await prisma.workspace.count();
    expect(createdWorkspace).not.toBeNull();

    const createdUser = await prisma.user.findUnique({
      where: { email: 'new.user@example.com' },
    });
    const userCountAfterRegister = await prisma.user.count();

    expect(createdUser).not.toBeNull();
    expect(createdUser?.workspaceId).toBe(createdWorkspace?.id);
    expect(createdUser?.role).toBe(UserRole.ADMIN);
    expect(createdUser?.password).not.toBe('secret123');
    expect(createdUser?.password).toContain(':');
    expect(workspaceCountAfterRegister).toBe(initialWorkspaceCount + 1);
    expect(userCountAfterRegister).toBe(initialUserCount + 1);
  });

  it('assigns ADMIN role when workspace is created from fallback workspaceName', async () => {
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'fallback.owner@example.com',
        password: 'secret123',
        firstName: 'Fallback',
        lastName: 'Owner',
        workspaceId: 'non-existing-workspace-id',
        workspaceName: 'Fallback Created Workspace',
      })
      .expect(201);

    const createdWorkspace = await prisma.workspace.findFirst({
      where: { name: 'Fallback Created Workspace' },
    });
    const createdUser = await prisma.user.findUnique({
      where: { email: 'fallback.owner@example.com' },
    });

    expect(createdWorkspace).not.toBeNull();
    expect(createdUser).not.toBeNull();
    expect(createdUser?.workspaceId).toBe(createdWorkspace?.id);
    expect(createdUser?.role).toBe(UserRole.ADMIN);
    expect(await prisma.workspace.count()).toBe(initialWorkspaceCount + 1);
    expect(await prisma.user.count()).toBe(initialUserCount + 1);
  });

  it('creates exactly one workspace when workspace does not exist', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'workspace.verify@example.com',
        password: 'secret123',
        firstName: 'Workspace',
        lastName: 'Verifier',
        avatar: null,
        workspaceName: 'Created Workspace For Test',
      })
      .expect(201);

    const createdWorkspaces = await prisma.workspace.findMany({
      where: { name: 'Created Workspace For Test' },
    });

    expect(createdWorkspaces).toHaveLength(1);
    expect(createdWorkspaces[0].name).toBe('Created Workspace For Test');
  });

  it('adds user to the requested existing workspace by workspaceId', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Target Workspace' },
    });

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'workspace.member@example.com',
        password: 'secret123',
        firstName: 'Member',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
      })
      .expect(201);

    const createdUser = await prisma.user.findUnique({
      where: { email: 'workspace.member@example.com' },
    });

    expect(createdUser).not.toBeNull();
    expect(createdUser?.workspaceId).toBe(workspace.id);
    expect(createdUser?.role).toBe(UserRole.USER);
  });

  it('returns conflict and keeps a single user when email already exists', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Conflict Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'existing@example.com',
        password: 'salt:hash',
        firstName: 'Existing',
        lastName: 'User',
        avatar: '',
        workspaceId: workspace.id,
      },
    });

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'existing@example.com',
        password: 'secret123',
        firstName: 'Existing',
        lastName: 'User',
        avatar: null,
        workspaceName: 'Conflict Workspace',
      })
      .expect(409);

    expect(response.body.message).toBe('User already exists');
    expect(response.body.error).toBe('Conflict');

    const usersCount = await prisma.user.count({
      where: { email: 'existing@example.com' },
    });
    expect(usersCount).toBe(1);
  });

  it('sets a default avatar when avatar is null', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'default.avatar@example.com',
        password: 'secret123',
        firstName: 'Default',
        lastName: 'Avatar',
        avatar: null,
        workspaceName: 'Default Avatar Workspace',
      })
      .expect(201);

    const createdUser = await prisma.user.findUnique({
      where: { email: 'default.avatar@example.com' },
    });

    expect(createdUser).not.toBeNull();
    expect(createdUser?.avatar).toBe(
      'https://api.dicebear.com/9.x/initials/svg?seed=Default%20Avatar',
    );
  });

  it('ignores avatar string payload and falls back to default avatar', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Provided Avatar Workspace' },
    });
    const avatarUrl = 'https://example.com/avatar.png';

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'provided.avatar@example.com',
        password: 'secret123',
        firstName: 'Provided',
        lastName: 'Avatar',
        avatar: avatarUrl,
        workspaceId: workspace.id,
      })
      .expect(201);

    const createdUser = await prisma.user.findUnique({
      where: { email: 'provided.avatar@example.com' },
    });

    expect(createdUser).not.toBeNull();
    expect(createdUser?.avatar).toBe(
      'https://api.dicebear.com/9.x/initials/svg?seed=Provided%20Avatar',
    );
  });

  it('returns bad request and creates nothing when workspaceId is unknown and workspaceName is missing', async () => {
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'unknown.workspace@example.com',
        password: 'secret123',
        firstName: 'Unknown',
        lastName: 'Workspace',
        avatar: null,
        workspaceId: 'non-existent-workspace-id',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.message).toBe(
      'Workspace not found and workspaceName is missing',
    );

    const workspaceCountAfterRequest = await prisma.workspace.count();
    const userCountAfterRequest = await prisma.user.count();
    expect(workspaceCountAfterRequest).toBe(initialWorkspaceCount);
    expect(userCountAfterRequest).toBe(initialUserCount);
  });

  it('returns bad request when email format is invalid', async () => {
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'invalid-email-format',
        password: 'secret123',
        firstName: 'Invalid',
        lastName: 'Email',
        avatar: null,
        workspaceName: 'Invalid Email Workspace',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(JSON.stringify(response.body)).toContain('Invalid email format');

    const workspaceCountAfterRequest = await prisma.workspace.count();
    const userCountAfterRequest = await prisma.user.count();
    expect(workspaceCountAfterRequest).toBe(initialWorkspaceCount);
    expect(userCountAfterRequest).toBe(initialUserCount);
  });

  it('returns bad request when password is too short', async () => {
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'short.password@example.com',
        password: '12345',
        firstName: 'Short',
        lastName: 'Password',
        avatar: null,
        workspaceName: 'Short Password Workspace',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(JSON.stringify(response.body)).toContain(
      'Password must be at least 6 characters',
    );

    const workspaceCountAfterRequest = await prisma.workspace.count();
    const userCountAfterRequest = await prisma.user.count();
    expect(workspaceCountAfterRequest).toBe(initialWorkspaceCount);
    expect(userCountAfterRequest).toBe(initialUserCount);
  });

  it('returns bad request when workspace fields are missing', async () => {
    const initialWorkspaceCount = await prisma.workspace.count();
    const initialUserCount = await prisma.user.count();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'missing.workspace@example.com',
        password: 'secret123',
        firstName: 'Missing',
        lastName: 'Workspace',
        avatar: null,
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.statusCode).toBe(400);

    const workspaceCountAfterRequest = await prisma.workspace.count();
    console.log('workspaceCountAfterRequest', workspaceCountAfterRequest);
    const userCountAfterRequest = await prisma.user.count();
    expect(workspaceCountAfterRequest).toBe(initialWorkspaceCount);
    expect(userCountAfterRequest).toBe(initialUserCount);
  });

  it('returns bad request with custom format when avatar extension is invalid', async () => {
    const initialUserCount = await prisma.user.count();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .field('email', 'invalid.avatar.type@example.com')
      .field('password', 'secret123')
      .field('firstName', 'Invalid')
      .field('lastName', 'AvatarType')
      .field('workspaceName', 'Avatar Type Workspace')
      .attach('avatar', Buffer.from('plain text file'), 'avatar.txt')
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.statusCode).toBe(400);
    expect(response.body.traceId).toBeDefined();
    expect(response.body.message).toBe(
      'Invalid avatar file type. Allowed types: jpg, jpeg, png, webp',
    );

    const userAfterRequest = await prisma.user.findUnique({
      where: { email: 'invalid.avatar.type@example.com' },
    });
    const userCountAfterRequest = await prisma.user.count();
    expect(userAfterRequest).toBeNull();
    expect(userCountAfterRequest).toBe(initialUserCount);
  });

  it('returns bad request with custom format when avatar is larger than 5MB', async () => {
    const initialUserCount = await prisma.user.count();
    const oversizedAvatar = Buffer.alloc(5 * 1024 * 1024 + 1, 1);

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .field('email', 'oversized.avatar@example.com')
      .field('password', 'secret123')
      .field('firstName', 'Oversized')
      .field('lastName', 'Avatar')
      .field('workspaceName', 'Oversized Avatar Workspace')
      .attach('avatar', oversizedAvatar, 'avatar.png')
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.statusCode).toBe(400);
    expect(response.body.traceId).toBeDefined();
    expect(response.body.message).toContain(
      'Validation failed (expected size is less than',
    );

    const userAfterRequest = await prisma.user.findUnique({
      where: { email: 'oversized.avatar@example.com' },
    });
    const userCountAfterRequest = await prisma.user.count();
    expect(userAfterRequest).toBeNull();
    expect(userCountAfterRequest).toBe(initialUserCount);
  });
});
