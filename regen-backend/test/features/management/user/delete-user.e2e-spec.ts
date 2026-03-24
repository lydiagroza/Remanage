import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '.prisma/client';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Delete User Endpoint (e2e)', () => {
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

  it('soft deletes a user when authenticated user is admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Delete User Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'admin.delete.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const member = await prisma.user.create({
      data: {
        email: 'member.delete.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Member',
        lastName: 'User',
        role: UserRole.USER,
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
      .delete(`/user/${member.id}`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toEqual({
      message: 'User deleted successfully',
    });

    const deletedUser = await prisma.user.findUnique({
      where: { id: member.id },
    });

    expect(deletedUser).not.toBeNull();
    expect(deletedUser?.isDeleted).toBe(true);
  });

  it('returns forbidden when authenticated user is not admin', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Non Admin Workspace' },
    });

    const member = await prisma.user.create({
      data: {
        email: 'member.not.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Member',
        lastName: 'User',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const targetUser = await prisma.user.create({
      data: {
        email: 'target.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Target',
        lastName: 'User',
        role: UserRole.USER,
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
      .delete(`/user/${targetUser.id}`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Admin access required.');
  });

  it('returns not found when user does not exist in workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Missing User Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'admin.missing.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Admin',
        lastName: 'Missing',
        role: UserRole.ADMIN,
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
      .delete('/user/non-existent-user-id')
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(404);

    expect(response.body.error).toBe('Not Found');
    expect(response.body.message).toBe('User not found in the current workspace');
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
