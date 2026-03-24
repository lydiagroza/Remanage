import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Category By Id Endpoint (e2e)', () => {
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

  it('returns category from authenticated workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Category By Id Workspace' },
    });

    const user = await prisma.user.create({
      data: {
        email: 'category.by.id.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Category',
        lastName: 'Reader',
        workspaceId: workspace.id,
      },
    });

    const otherUser = await prisma.user.create({
      data: {
        email: 'category.by.id.other@example.com',
        password: hashPassword('secret123'),
        firstName: 'Other',
        lastName: 'User',
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Fuel',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        categoryId: category.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        workspaceId: workspace.id,
        userId: otherUser.id,
        categoryId: category.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: user.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/category/${category.id}`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        id: category.id,
        name: 'Fuel',
        workspaceId: workspace.id,
        assignedUsers: expect.any(Array),
        assignedUsersCount: 2,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
  });

  it('returns not found when category is missing from authenticated workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Category Missing Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Category Other Workspace' },
    });

    const user = await prisma.user.create({
      data: {
        email: 'category.missing.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Category',
        lastName: 'Missing',
        workspaceId: workspace.id,
      },
    });

    const otherWorkspaceCategory = await prisma.category.create({
      data: {
        name: 'Other workspace category',
        workspaceId: otherWorkspace.id,
      },
    });

    const deletedCategory = await prisma.category.create({
      data: {
        name: 'Deleted category',
        workspaceId: workspace.id,
        isDeleted: true,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: user.email,
        password: 'secret123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/category/${otherWorkspaceCategory.id}`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(404);

    const response = await request(app.getHttpServer())
      .get(`/category/${deletedCategory.id}`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(404);

    expect(response.body.message).toBe('Category not found in the current workspace');
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
