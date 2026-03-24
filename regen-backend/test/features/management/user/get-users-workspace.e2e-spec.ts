import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '.prisma/client';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Workspace Users Endpoint (e2e)', () => {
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

  it('returns active users from current workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Team Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Other Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'team.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Team',
        lastName: 'Owner',
        avatar: null,
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'team.member@example.com',
        password: hashPassword('secret123'),
        firstName: 'Team',
        lastName: 'Member',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'team.deleted@example.com',
        password: hashPassword('secret123'),
        firstName: 'Deleted',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
        isDeleted: true,
      },
    });

    await prisma.user.create({
      data: {
        email: 'other.workspace@example.com',
        password: hashPassword('secret123'),
        firstName: 'Other',
        lastName: 'Workspace',
        avatar: null,
        workspaceId: otherWorkspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'team.owner@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    expect(response.body.every((user: any) => user.workspaceId === workspace.id)).toBe(
      true,
    );
    expect(response.body.some((user: any) => user.email === 'team.deleted@example.com')).toBe(
      false,
    );
    expect(
      response.body.some((user: any) => user.email === 'other.workspace@example.com'),
    ).toBe(false);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        firstName: expect.any(String),
        lastName: expect.any(String),
        email: expect.any(String),
        role: expect.any(String),
        workspaceId: workspace.id,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
  });

  it('applies where filter from query params', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Filter Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'filter.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Filter',
        lastName: 'Owner',
        avatar: null,
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'alice@example.com',
        password: hashPassword('secret123'),
        firstName: 'Alice',
        lastName: 'A',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'bob@example.com',
        password: hashPassword('secret123'),
        firstName: 'Bob',
        lastName: 'B',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'filter.owner@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({
        page: 1,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        where: {
          firstName: {
            equals: 'Alice',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].firstName).toBe('Alice');
    expect(response.body[0].email).toBe('alice@example.com');
  });

  it('applies pagination from request body', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Pagination Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'pagination.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Owner',
        lastName: 'Pagination',
        avatar: null,
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'pagination.one@example.com',
        password: hashPassword('secret123'),
        firstName: 'One',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'pagination.two@example.com',
        password: hashPassword('secret123'),
        firstName: 'Two',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'pagination.owner@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({
        page: 1,
        limit: 1,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
  });

  it('filters users by searchValue on firstName or lastName (case-insensitive)', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Search Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'search.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Search',
        lastName: 'Owner',
        avatar: null,
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'search.alice@example.com',
        password: hashPassword('secret123'),
        firstName: 'Alice',
        lastName: 'Johnson',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'search.mary@example.com',
        password: hashPassword('secret123'),
        firstName: 'Mary',
        lastName: 'SmITh',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'search.bob@example.com',
        password: hashPassword('secret123'),
        firstName: 'Bob',
        lastName: 'Miller',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'search.owner@example.com',
        password: 'secret123',
      })
      .expect(201);

    const firstNameSearchResponse = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({
        searchValue: 'aLi',
        sortBy: 'createdAt',
        sortOrder: 'asc',
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(firstNameSearchResponse.body).toHaveLength(1);
    expect(firstNameSearchResponse.body[0].email).toBe('search.alice@example.com');
    expect(firstNameSearchResponse.body[0].firstName).toBe('Alice');

    const lastNameSearchResponse = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({
        searchValue: 'sMi',
        sortBy: 'createdAt',
        sortOrder: 'asc',
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(lastNameSearchResponse.body).toHaveLength(1);
    expect(lastNameSearchResponse.body[0].email).toBe('search.mary@example.com');
    expect(lastNameSearchResponse.body[0].lastName).toBe('SmITh');
  });

  it('returns bad request for invalid where operator payload', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Invalid Filter Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'invalid.filter.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Invalid',
        lastName: 'Filter',
        avatar: null,
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'invalid.filter.owner@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({
        where: {
          firstName: {
            equals: 'Invalid',
            contains: 'In',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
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
        role: UserRole.ADMIN,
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
      .post('/user/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.message).toBe(
      `Missing required header: ${HEADER_KEYS.WORKSPACE_ID}`,
    );
  });

  it('returns forbidden when workspace header does not match user workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Correct Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Wrong Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'workspace.forbidden@example.com',
        password: hashPassword('secret123'),
        firstName: 'Forbidden',
        lastName: 'User',
        avatar: null,
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'workspace.forbidden@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, otherWorkspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Access denied for the provided workspace.');
  });

  it('returns forbidden when authenticated user is not admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Non Admin Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'non.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Non',
        lastName: 'Admin',
        avatar: null,
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'non.admin@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Admin access required.');
  });

  it('returns forbidden for non-admin with valid query payload', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Non Admin Filter Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'non.admin.filter@example.com',
        password: hashPassword('secret123'),
        firstName: 'Non',
        lastName: 'Admin',
        avatar: null,
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    await prisma.user.create({
      data: {
        email: 'visible.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Visible',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'non.admin.filter@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({
        page: 1,
        limit: 10,
        where: {
          firstName: {
            equals: 'Visible',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Admin access required.');
  });

  it('returns unauthorized when token is missing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Unauthorized Workspace' },
    });

    const response = await request(app.getHttpServer())
      .post('/user/workspace')
      .send({})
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
