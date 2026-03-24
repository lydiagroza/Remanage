import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../helpers/database-cleanup.helper';

describe('Auth Login Endpoint (e2e)', () => {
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

  it('returns jwt for valid credentials', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Login Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'john.doe@example.com',
        password: hashPassword('secret123'),
        firstName: 'John',
        lastName: 'Doe',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'John.Doe@Example.com ',
        password: 'secret123',
      })
      .expect(201);

    expect(response.body).toHaveProperty('jwt');
    expect(typeof response.body.jwt).toBe('string');
    expect(response.body.jwt.length).toBeGreaterThan(0);
  });

  it('returns bad request for unknown email', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'missing.user@example.com',
        password: 'secret123',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.message).toBe('Invalid email or password');
  });

  it('returns bad request for incorrect password', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Password Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'password.user@example.com',
        password: hashPassword('correct-password'),
        firstName: 'Password',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
      },
    });

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'password.user@example.com',
        password: 'wrong-password',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.message).toBe('Invalid email or password');
  });

  it('returns bad request for deleted users', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Deleted User Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'deleted.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Deleted',
        lastName: 'User',
        avatar: null,
        workspaceId: workspace.id,
        isDeleted: true,
      },
    });

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'deleted.user@example.com',
        password: 'secret123',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(response.body.message).toBe('Invalid email or password');
  });

  it('returns bad request when email format is invalid', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'invalid-email-format',
        password: 'secret123',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(JSON.stringify(response.body)).toContain('Invalid email format');
  });

  it('returns bad request when password is too short', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'short.password@example.com',
        password: '12345',
      })
      .expect(400);

    expect(response.body.error).toBe('Bad Request');
    expect(JSON.stringify(response.body)).toContain(
      'Password must be at least 6 characters',
    );
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
