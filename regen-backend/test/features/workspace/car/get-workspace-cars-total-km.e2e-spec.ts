import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Workspace Cars Total Km Endpoint (e2e)', () => {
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

  it('returns all workspace cars with total km by category users in date range', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Cars Total Km Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'cars.total.km.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const userInCategory = await prisma.user.create({
      data: {
        email: 'cars.total.km.user.in.category@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'InCategory',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const userOutCategory = await prisma.user.create({
      data: {
        email: 'cars.total.km.user.out.category@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'OutCategory',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Fuel Category',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: userInCategory.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });

    const carA = await prisma.car.create({
      data: {
        name: 'Car A',
        plateNumber: 'CAR-A',
        consumtion: 8.1,
        workspaceId: workspace.id,
      },
    });
    const carB = await prisma.car.create({
      data: {
        name: 'Car B',
        plateNumber: 'CAR-B',
        consumtion: 7.4,
        workspaceId: workspace.id,
      },
    });

    await prisma.route.create({
      data: {
        startKm: 100,
        endKm: 170,
        date: new Date('2026-03-10T10:00:00.000Z'),
        userId: userInCategory.id,
        carId: carA.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });
    await prisma.route.create({
      data: {
        startKm: 170,
        endKm: 190,
        date: new Date('2026-03-11T10:00:00.000Z'),
        userId: userInCategory.id,
        carId: carA.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });
    await prisma.route.create({
      data: {
        startKm: 50,
        endKm: 60,
        date: new Date('2026-03-12T10:00:00.000Z'),
        userId: userInCategory.id,
        carId: carB.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.route.create({
      data: {
        startKm: 0,
        endKm: 500,
        date: new Date('2026-03-11T10:00:00.000Z'),
        userId: userOutCategory.id,
        carId: carA.id,
        categoryId: category.id,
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
      .post('/workspace/car/workspace/total-km')
      .send({
        startDate: '2026-03-10T00:00:00.000Z',
        endDate: '2026-03-12T23:59:59.999Z',
        categoryId: category.id,
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);

    const byId = new Map<string, any>(
      response.body.map((car: any) => [car.id, car]),
    );

    expect(byId.get(carA.id)).toEqual(
      expect.objectContaining({
        id: carA.id,
        name: carA.name,
        plateNumber: carA.plateNumber,
        consumtion: carA.consumtion,
        totalKm: 90,
      }),
    );
    expect(byId.get(carA.id).averageLiterConsumed).toBeCloseTo(3.645, 6);
    expect(byId.get(carB.id)).toEqual(
      expect.objectContaining({
        id: carB.id,
        name: carB.name,
        plateNumber: carB.plateNumber,
        consumtion: carB.consumtion,
        totalKm: 10,
      }),
    );
    expect(byId.get(carB.id).averageLiterConsumed).toBeCloseTo(0.74, 6);
  });

  it('returns not found when category does not belong to workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Cars Total Km Workspace A' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Cars Total Km Workspace B' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'cars.total.km.not.found.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const otherCategory = await prisma.category.create({
      data: {
        name: 'Other Category',
        workspaceId: otherWorkspace.id,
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
      .post('/workspace/car/workspace/total-km')
      .send({
        startDate: '2026-03-10T00:00:00.000Z',
        endDate: '2026-03-12T23:59:59.999Z',
        categoryId: otherCategory.id,
      })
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
