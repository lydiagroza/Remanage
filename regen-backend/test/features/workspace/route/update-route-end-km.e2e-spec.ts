import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Update Route End Km Endpoint (e2e)', () => {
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

  it('updates end km when route belongs to authenticated user', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Update Route Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.update.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Owner',
        workspaceId: workspace.id,
      },
    });

    const categoryId = await createCategory(
      prisma,
      workspace.id,
      'Update Route Category',
    );

    const route = await prisma.route.create({
      data: {
        workspaceId: workspace.id,
        userId: owner.id,
        carId: await createCar(prisma, workspace.id, 'OWN-001'),
        categoryId,
        startKm: 1500,
        date: new Date('2026-03-19T10:00:00.000Z'),
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: owner.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .patch(`/workspace/route/update/${route.id}/end-km`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .send({ endKm: 1720 })
      .expect(200);

    expect(response.body).toEqual({
      message: 'Route end km updated successfully',
    });

    const persistedRoute = await prisma.route.findUnique({
      where: { id: route.id },
    });
    expect(persistedRoute?.endKm).toBe(1720);
    expect(persistedRoute?.startKm).toBe(1500);
  });

  it('returns forbidden when authenticated user is not the route owner', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Ownership Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.owner.forbidden@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Owner',
        workspaceId: workspace.id,
      },
    });

    const intruder = await prisma.user.create({
      data: {
        email: 'route.intruder@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Intruder',
        workspaceId: workspace.id,
      },
    });

    const categoryId = await createCategory(
      prisma,
      workspace.id,
      'Ownership Category',
    );

    const route = await prisma.route.create({
      data: {
        workspaceId: workspace.id,
        userId: owner.id,
        carId: await createCar(prisma, workspace.id, 'OWN-002'),
        categoryId,
        startKm: 900,
        date: new Date('2026-03-19T11:00:00.000Z'),
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: intruder.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .patch(`/workspace/route/update/${route.id}/end-km`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .send({ endKm: 980 })
      .expect(403);

    expect(response.body.message).toBe('You can update only your own route');
    expect(response.body.error).toBe('Forbidden');

    const persistedRoute = await prisma.route.findUnique({
      where: { id: route.id },
    });
    expect(persistedRoute?.endKm).toBeNull();
  });

  it('returns bad request when end km is lower than start km', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Invalid Km Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.km.validation@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Validator',
        workspaceId: workspace.id,
      },
    });

    const categoryId = await createCategory(
      prisma,
      workspace.id,
      'Validation Category',
    );

    const route = await prisma.route.create({
      data: {
        workspaceId: workspace.id,
        userId: owner.id,
        carId: await createCar(prisma, workspace.id, 'OWN-003'),
        categoryId,
        startKm: 500,
        date: new Date('2026-03-19T12:00:00.000Z'),
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: owner.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .patch(`/workspace/route/update/${route.id}/end-km`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .send({ endKm: 499 })
      .expect(400);

    expect(response.body.message).toBe('End km cannot be lower than start km');
    expect(response.body.error).toBe('Bad Request');

    const persistedRoute = await prisma.route.findUnique({
      where: { id: route.id },
    });
    expect(persistedRoute?.endKm).toBeNull();
  });

  it('returns not found when route does not exist in current workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Not Found Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.notfound@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'NotFound',
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: owner.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .patch('/workspace/route/update/non-existent-route-id/end-km')
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .send({ endKm: 1000 })
      .expect(404);

    expect(response.body.message).toBe('Route not found in this workspace');
    expect(response.body.error).toBe('Not Found');
  });
});

async function createCar(
  prisma: PrismaService,
  workspaceId: string,
  plateNumber: string,
): Promise<string> {
  const car = await prisma.car.create({
    data: {
      name: `Car ${plateNumber}`,
      plateNumber,
      consumtion: 8.5,
      workspaceId,
    },
  });

  return car.id;
}

async function createCategory(
  prisma: PrismaService,
  workspaceId: string,
  name: string,
): Promise<string> {
  const category = await prisma.category.create({
    data: {
      name,
      workspaceId,
    },
  });

  return category.id;
}

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
