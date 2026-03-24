import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Assign Users To Category Endpoint (e2e)', () => {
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

  it('assigns users to category when authenticated user is admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Assign Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'assign.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Assign',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const firstUser = await prisma.user.create({
      data: {
        email: 'assign.user.one@example.com',
        password: hashPassword('secret123'),
        firstName: 'Assign',
        lastName: 'One',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const secondUser = await prisma.user.create({
      data: {
        email: 'assign.user.two@example.com',
        password: hashPassword('secret123'),
        firstName: 'Assign',
        lastName: 'Two',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Office Supplies',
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
      .post(`/category/${category.id}/assign-users`)
      .send({
        userIds: [firstUser.id, secondUser.id],
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toEqual({
      message: 'Users assigned to category successfully',
    });

    const assignments = await prisma.userCategory.findMany({
      where: {
        workspaceId: workspace.id,
        categoryId: category.id,
      },
      orderBy: {
        userId: 'asc',
      },
    });

    expect(assignments).toHaveLength(2);
    expect(assignments.map((item) => item.userId).sort()).toEqual(
      [firstUser.id, secondUser.id].sort(),
    );
  });

  it('returns forbidden when authenticated user is not admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Assign Forbidden Workspace' },
    });

    const member = await prisma.user.create({
      data: {
        email: 'assign.member@example.com',
        password: hashPassword('secret123'),
        firstName: 'Assign',
        lastName: 'Member',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Fuel',
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: member.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(`/category/${category.id}/assign-users`)
      .send({
        userIds: [member.id],
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Admin access required.');
  });

  it('returns not found when one or more users are outside current workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Assign Missing Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Assign Other Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'assign.validation.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Assign',
        lastName: 'Validation',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const localUser = await prisma.user.create({
      data: {
        email: 'assign.validation.local@example.com',
        password: hashPassword('secret123'),
        firstName: 'Local',
        lastName: 'User',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const otherWorkspaceUser = await prisma.user.create({
      data: {
        email: 'assign.validation.other@example.com',
        password: hashPassword('secret123'),
        firstName: 'Other',
        lastName: 'Workspace',
        role: UserRole.USER,
        workspaceId: otherWorkspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Maintenance',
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
      .post(`/category/${category.id}/assign-users`)
      .send({
        userIds: [localUser.id, otherWorkspaceUser.id],
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(404);

    expect(response.body.error).toBe('Not Found');
    expect(response.body.message).toBe(
      'One or more users were not found in the current workspace',
    );
  });

  it('accepts empty userIds array and keeps assignments unchanged', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Assign Empty Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'assign.empty.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Assign',
        lastName: 'Empty',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Consumables',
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
      .post(`/category/${category.id}/assign-users`)
      .send({
        userIds: [],
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toEqual({
      message: 'Users assigned to category successfully',
    });

    const assignments = await prisma.userCategory.findMany({
      where: {
        workspaceId: workspace.id,
        categoryId: category.id,
      },
    });

    expect(assignments).toHaveLength(0);
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
