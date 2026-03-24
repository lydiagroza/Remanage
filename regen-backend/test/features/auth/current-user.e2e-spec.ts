import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import { sign } from 'jsonwebtoken';
import * as request from 'supertest';
import { ENV } from 'src/common/config/env.config';
import { AppModule } from 'src/app/app.module';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../helpers/database-cleanup.helper';

describe('Auth Current User Endpoint (e2e)', () => {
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

  it('returns current user details for a valid token', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Current User Workspace' },
    });

    const createdUser = await prisma.user.create({
      data: {
        email: 'john.current@example.com',
        password: hashPassword('secret123'),
        firstName: 'John',
        lastName: 'Current',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'john.current@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/auth/current')
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: createdUser.id,
      firstName: 'John',
      lastName: 'Current',
      email: 'john.current@example.com',
      avatar: null,
      role: 'USER',
      workspaceId: workspace.id,
    });
    expect(typeof response.body.createdAt).toBe('string');
    expect(typeof response.body.updatedAt).toBe('string');
  });

  it('returns not found when token user does not exist', async () => {
    const jwt = sign(
      { userId: 'non-existent-user-id', email: 'ghost@example.com' },
      ENV.JWT_SECRET,
      { expiresIn: '7d' },
    );

    const response = await request(app.getHttpServer())
      .get('/auth/current')
      .set('Authorization', `Bearer ${jwt}`)
      .expect(404);

    expect(response.body.error).toBe('Not Found');
    expect(response.body.message).toBe('User not found');
  });

  it('returns unauthorized when authorization header is missing', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/current')
      .expect(401);

    expect(response.body.error).toBe('Unauthorized');
    expect(response.body.message).toBe(
      'Custom Unauthorized Message: Please provide a valid JWT token.',
    );
  });

  it('returns unauthorized when token is invalid', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/current')
      .set('Authorization', 'Bearer invalid-token')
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
