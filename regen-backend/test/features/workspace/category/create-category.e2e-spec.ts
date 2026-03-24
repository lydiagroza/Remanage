import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '.prisma/client';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Create Category Endpoint (e2e)', () => {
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

  it('creates category when authenticated user is manager', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Manager Workspace' },
    });

    const manager = await prisma.user.create({
      data: {
        email: 'manager.category@example.com',
        password: hashPassword('secret123'),
        firstName: 'Manager',
        lastName: 'User',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: manager.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/category/create')
      .send({ name: 'Office Supplies' })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(201);

    expect(response.body).toEqual({
      message: 'Category created successfully',
    });

    const persistedCategory = await prisma.category.findFirst({
      where: {
        name: 'Office Supplies',
        workspaceId: workspace.id,
        isDeleted: false,
      },
    });
    expect(persistedCategory).not.toBeNull();
  });

  it('returns forbidden when authenticated user is not manager', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'User Workspace' },
    });

    const member = await prisma.user.create({
      data: {
        email: 'member.category@example.com',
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
        email: member.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/category/create')
      .send({ name: 'Should Fail' })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Manager access required.');
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
