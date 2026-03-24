import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Workspace Categories Endpoint (e2e)', () => {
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

  it('returns active categories from current workspace for admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Category Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Other Category Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'category.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Category',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const visibleCategory = await prisma.category.create({
      data: {
        name: 'Fuel',
        workspaceId: workspace.id,
      },
    });

    await prisma.category.create({
      data: {
        name: 'Food',
        workspaceId: workspace.id,
      },
    });

    await prisma.category.create({
      data: {
        name: 'Deleted category',
        workspaceId: workspace.id,
        isDeleted: true,
      },
    });

    await prisma.category.create({
      data: {
        name: 'Other workspace category',
        workspaceId: otherWorkspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        workspaceId: workspace.id,
        userId: admin.id,
        categoryId: visibleCategory.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: admin.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/category/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    expect(response.body.every((category: any) => category.workspaceId === workspace.id)).toBe(
      true,
    );
    expect(
      response.body.some((category: any) => category.name === 'Other workspace category'),
    ).toBe(false);
    expect(
      response.body.some((category: any) => category.name === 'Deleted category'),
    ).toBe(false);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        workspaceId: workspace.id,
        assignedUsers: expect.any(Array),
        assignedUsersCount: expect.any(Number),
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
  });

  it('applies where filter payload', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Category Filter Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'category.filter.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Filter',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.category.create({
      data: {
        name: 'Fuel',
        workspaceId: workspace.id,
      },
    });

    await prisma.category.create({
      data: {
        name: 'Food',
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: admin.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/category/workspace')
      .send({
        where: {
          name: {
            equals: 'Fuel',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('Fuel');
  });

  it('returns forbidden when authenticated user is not admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Category Non Admin Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'category.member@example.com',
        password: hashPassword('secret123'),
        firstName: 'Category',
        lastName: 'Member',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'category.member@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/category/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Admin access required.');
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
