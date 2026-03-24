import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

const twoRouteItems = [
  { name: 'Stop A', order: 0 },
  { name: 'Stop B', order: 1 },
];

describe('Create Route Endpoint (e2e)', () => {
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

  it('creates route and uses authenticated userId from token', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Owner',
        workspaceId: workspace.id,
      },
    });

    const otherUser = await prisma.user.create({
      data: {
        email: 'route.other@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Other',
        workspaceId: workspace.id,
      },
    });

    const car = await prisma.car.create({
      data: {
        name: 'Main Car',
        plateNumber: 'ABC-1234',
        consumtion: 11.2,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Assigned Category',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: owner.id,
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

    const date = new Date('2026-03-19T10:00:00.000Z');

    const response = await request(app.getHttpServer())
      .post('/workspace/route/create')
      .send({
        startKm: 1200,
        date: date.toISOString(),
        carId: car.id,
        categoryId: category.id,
        routeItems: [
          { name: 'Warehouse pickup', order: 0 },
          { name: 'Client dropoff', order: 1 },
        ],
        userId: otherUser.id,
        endKm: 1450,
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(201);

    expect(response.body).toEqual({
      message: 'Route created successfully',
    });

    const persistedRoute = await prisma.route.findFirst({
      where: {
        workspaceId: workspace.id,
        carId: car.id,
        categoryId: category.id,
        startKm: 1200,
      },
      include: {
        routeItems: {
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    expect(persistedRoute).not.toBeNull();
    expect(persistedRoute?.userId).toBe(owner.id);
    expect(persistedRoute?.endKm).toBeNull();
    expect(persistedRoute?.date.toISOString()).toBe(date.toISOString());
    expect(persistedRoute?.routeItems).toEqual([
      expect.objectContaining({
        name: 'Warehouse pickup',
        order: 0,
        workspaceId: workspace.id,
      }),
      expect.objectContaining({
        name: 'Client dropoff',
        order: 1,
        workspaceId: workspace.id,
      }),
    ]);
  });

  it('returns bad request when routeItems has fewer than 2 items', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Items Validation Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.items.validation@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Validation',
        workspaceId: workspace.id,
      },
    });

    const car = await prisma.car.create({
      data: {
        name: 'Validation Car',
        plateNumber: 'VAL-01',
        consumtion: 8,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Validation Category',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: owner.id,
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
      .post('/workspace/route/create')
      .send({
        startKm: 100,
        date: new Date('2026-03-19T10:00:00.000Z').toISOString(),
        carId: car.id,
        categoryId: category.id,
        routeItems: [{ name: 'Only stop', order: 0 }],
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(400);

    expect(response.body.message).toMatch(/At least 2 route items are required/);

    const responseEmpty = await request(app.getHttpServer())
      .post('/workspace/route/create')
      .send({
        startKm: 100,
        date: new Date('2026-03-19T10:00:00.000Z').toISOString(),
        carId: car.id,
        categoryId: category.id,
        routeItems: [],
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(400);

    expect(responseEmpty.body.message).toMatch(/At least 2 route items are required/);
  });

  it('returns unauthorized when JWT token is missing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Unauthorized Workspace' },
    });

    const car = await prisma.car.create({
      data: {
        name: 'Unauthorized Car',
        plateNumber: 'NO-TOKEN',
        consumtion: 8.1,
        workspaceId: workspace.id,
      },
    });

    await request(app.getHttpServer())
      .post('/workspace/route/create')
      .send({
        startKm: 1,
        date: new Date('2026-03-19T10:00:00.000Z').toISOString(),
        carId: car.id,
        categoryId: car.id,
        routeItems: twoRouteItems,
      })
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(401);

    const persistedRoutes = await prisma.route.findMany({
      where: { workspaceId: workspace.id },
    });
    expect(persistedRoutes).toHaveLength(0);
  });

  it('returns forbidden when car does not belong to authenticated workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Route Workspace Allowed' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Route Workspace Denied' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.denied@example.com',
        password: hashPassword('secret123'),
        firstName: 'Route',
        lastName: 'Denied',
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Assigned Category',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: owner.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });

    const carFromOtherWorkspace = await prisma.car.create({
      data: {
        name: 'Foreign Car',
        plateNumber: 'OUT-999',
        consumtion: 9.6,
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
      .post('/workspace/route/create')
      .send({
        startKm: 250,
        date: new Date('2026-03-19T11:00:00.000Z').toISOString(),
        carId: carFromOtherWorkspace.id,
        categoryId: category.id,
        routeItems: twoRouteItems,
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.message).toBe(
      'You are not assigned to the selected car in this workspace',
    );
    expect(response.body.error).toBe('Forbidden');

    const persistedRoutes = await prisma.route.findMany({
      where: { workspaceId: workspace.id },
    });
    expect(persistedRoutes).toHaveLength(0);

    const persistedRouteItems = await prisma.routeItem.findMany({
      where: { workspaceId: workspace.id },
    });
    expect(persistedRouteItems).toHaveLength(0);
  });

  it('returns forbidden when user is not assigned to selected category', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'No Category Assignment Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'route.no.category@example.com',
        password: hashPassword('secret123'),
        firstName: 'No',
        lastName: 'Category',
        workspaceId: workspace.id,
      },
    });

    const car = await prisma.car.create({
      data: {
        name: 'Route Car',
        plateNumber: 'NOCAT-01',
        consumtion: 7.4,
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
      .post('/workspace/route/create')
      .send({
        startKm: 120,
        date: new Date('2026-03-19T12:00:00.000Z').toISOString(),
        carId: car.id,
        categoryId: await createCategory(prisma, workspace.id, 'No Category'),
        routeItems: twoRouteItems,
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.message).toBe(
      'You are not assigned to the selected category in this workspace',
    );
    expect(response.body.error).toBe('Forbidden');

    const persistedRoutes = await prisma.route.findMany({
      where: { workspaceId: workspace.id, userId: owner.id },
    });
    expect(persistedRoutes).toHaveLength(0);

    const persistedRouteItems = await prisma.routeItem.findMany({
      where: { workspaceId: workspace.id },
    });
    expect(persistedRouteItems).toHaveLength(0);
  });
});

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
