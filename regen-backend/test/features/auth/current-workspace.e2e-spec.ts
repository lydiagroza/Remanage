import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { AppModule } from 'src/app/app.module';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../helpers/database-cleanup.helper';

describe('Auth Current Workspace Endpoint (e2e)', () => {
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

  it('returns current workspace for authenticated user with matching header', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Current Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'workspace.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Workspace',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'workspace.user@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/auth/current-workspace')
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toMatchObject({
      id: workspace.id,
      name: 'Current Workspace',
    });
    expect(typeof response.body.createdAt).toBe('string');
    expect(typeof response.body.updatedAt).toBe('string');
  });

  it('returns bad request when workspace header is missing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Missing Header Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'missing.header@example.com',
        password: hashPassword('secret123'),
        firstName: 'Missing',
        lastName: 'Header',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'missing.header@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/auth/current-workspace')
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.message).toBe(
      `Missing required header: ${HEADER_KEYS.WORKSPACE_ID}`,
    );
  });

  it('returns forbidden when workspace header does not match user workspace', async () => {
    const userWorkspace = await prisma.workspace.create({
      data: { name: 'User Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Other Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'workspace.mismatch@example.com',
        password: hashPassword('secret123'),
        firstName: 'Workspace',
        lastName: 'Mismatch',
        avatar: null,
        workspaceId: userWorkspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'workspace.mismatch@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/auth/current-workspace')
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, otherWorkspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Access denied for the provided workspace.');
  });

  it('returns unauthorized when token is missing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Unauthorized Workspace' },
    });

    const response = await request(app.getHttpServer())
      .get('/auth/current-workspace')
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(401);

    expect(response.body.error).toBe('Unauthorized');
    expect(response.body.message).toBe(
      'Custom Unauthorized Message: Please provide a valid JWT token.',
    );
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
