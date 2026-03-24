import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get My Routes Endpoint (e2e)', () => {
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

  it('returns only routes from authenticated user in current workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'My Routes Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Other Routes Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'my.routes.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Owner',
        workspaceId: workspace.id,
      },
    });

    const otherUser = await prisma.user.create({
      data: {
        email: 'my.routes.other@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Other',
        workspaceId: workspace.id,
      },
    });

    const ownerCar = await prisma.car.create({
      data: {
        name: 'Owner Car',
        plateNumber: 'MINE-001',
        consumtion: 8.2,
        workspaceId: workspace.id,
      },
    });

    const otherUserCar = await prisma.car.create({
      data: {
        name: 'Other User Car',
        plateNumber: 'OTHER-001',
        consumtion: 9.1,
        workspaceId: workspace.id,
      },
    });

    const otherWorkspaceCar = await prisma.car.create({
      data: {
        name: 'Foreign Car',
        plateNumber: 'FOREIGN-001',
        consumtion: 7.6,
        workspaceId: otherWorkspace.id,
      },
    });

    const workspaceCategory = await prisma.category.create({
      data: {
        name: 'Routes Category',
        workspaceId: workspace.id,
      },
    });
    const otherWorkspaceCategory = await prisma.category.create({
      data: {
        name: 'Foreign Routes Category',
        workspaceId: otherWorkspace.id,
      },
    });

    const mine = await prisma.route.create({
      data: {
        startKm: 1200,
        endKm: 1280,
        date: new Date('2026-03-19T10:00:00.000Z'),
        userId: owner.id,
        carId: ownerCar.id,
        categoryId: workspaceCategory.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.route.create({
      data: {
        startKm: 450,
        endKm: 530,
        date: new Date('2026-03-19T11:00:00.000Z'),
        userId: otherUser.id,
        carId: otherUserCar.id,
        categoryId: workspaceCategory.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.route.create({
      data: {
        startKm: 990,
        endKm: 1080,
        date: new Date('2026-03-19T12:00:00.000Z'),
        userId: owner.id,
        carId: otherWorkspaceCar.id,
        categoryId: otherWorkspaceCategory.id,
        workspaceId: otherWorkspace.id,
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
      .post('/workspace/route/my-routes')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: mine.id,
        startKm: mine.startKm,
        endKm: mine.endKm,
        date: mine.date.toISOString(),
        carId: ownerCar.id,
        car: {
          id: ownerCar.id,
          name: ownerCar.name,
          plateNumber: ownerCar.plateNumber,
          consumtion: ownerCar.consumtion,
          workspaceId: workspace.id,
          createdAt: ownerCar.createdAt.toISOString(),
          updatedAt: ownerCar.updatedAt.toISOString(),
        },
        categoryId: workspaceCategory.id,
        workspaceId: workspace.id,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
  });

  it('returns only routes with null endKm when where.endKm.equals is null', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Null EndKm Filter Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'my.routes.null.endkm@example.com',
        password: hashPassword('secret123'),
        firstName: 'Null',
        lastName: 'EndKm',
        workspaceId: workspace.id,
      },
    });

    const car = await prisma.car.create({
      data: {
        name: 'Filter Car',
        plateNumber: 'NULL-EK-1',
        consumtion: 8,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Null EndKm Category',
        workspaceId: workspace.id,
      },
    });

    const openRoute = await prisma.route.create({
      data: {
        startKm: 100,
        endKm: null,
        date: new Date('2026-03-20T09:00:00.000Z'),
        userId: owner.id,
        carId: car.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.route.create({
      data: {
        startKm: 200,
        endKm: 350,
        date: new Date('2026-03-20T10:00:00.000Z'),
        userId: owner.id,
        carId: car.id,
        categoryId: category.id,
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
      .post('/workspace/route/my-routes')
      .send({
        where: {
          endKm: {
            equals: null,
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: openRoute.id,
        endKm: null,
        carId: car.id,
        car: expect.objectContaining({
          id: car.id,
          plateNumber: 'NULL-EK-1',
        }),
      }),
    );
  });

  it('returns unauthorized when JWT token is missing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'My Routes Unauthorized Workspace' },
    });

    await request(app.getHttpServer())
      .post('/workspace/route/my-routes')
      .send({})
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(401);
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
