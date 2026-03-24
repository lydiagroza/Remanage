import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Category Stats Endpoint (e2e)', () => {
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

  it('returns aggregated stats for a category in date range', async () => {
    const startDate = '2026-01-01T00:00:00.000Z';
    const endDate = '2026-01-31T23:59:59.999Z';

    const workspace = await prisma.workspace.create({
      data: { name: 'Stats Workspace' },
    });

    const admin = await prisma.user.create({
      data: {
        email: 'stats.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Stats',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const userOne = await prisma.user.create({
      data: {
        email: 'stats.user.one@example.com',
        password: hashPassword('secret123'),
        firstName: 'Stats',
        lastName: 'One',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const userTwo = await prisma.user.create({
      data: {
        email: 'stats.user.two@example.com',
        password: hashPassword('secret123'),
        firstName: 'Stats',
        lastName: 'Two',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const userOutsideCategory = await prisma.user.create({
      data: {
        email: 'stats.user.outside@example.com',
        password: hashPassword('secret123'),
        firstName: 'Stats',
        lastName: 'Outside',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Team A',
        workspaceId: workspace.id,
      },
    });

    const otherCategory = await prisma.category.create({
      data: {
        name: 'Team B',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.createMany({
      data: [
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOne.id,
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userTwo.id,
        },
      ],
    });

    const carOne = await prisma.car.create({
      data: {
        name: 'Car One',
        plateNumber: 'AB-01-AAA',
        consumtion: 8,
        workspaceId: workspace.id,
      },
    });

    const carTwo = await prisma.car.create({
      data: {
        name: 'Car Two',
        plateNumber: 'AB-02-BBB',
        consumtion: 10,
        workspaceId: workspace.id,
      },
    });

    await prisma.route.createMany({
      data: [
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOne.id,
          carId: carOne.id,
          date: new Date('2026-01-10T10:00:00.000Z'),
          startKm: 100,
          endKm: 160,
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userTwo.id,
          carId: carTwo.id,
          date: new Date('2026-01-11T10:00:00.000Z'),
          startKm: 200,
          endKm: 250,
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userTwo.id,
          carId: carTwo.id,
          date: new Date('2026-01-12T10:00:00.000Z'),
          startKm: 300,
          endKm: null,
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOutsideCategory.id,
          carId: carOne.id,
          date: new Date('2026-01-12T11:00:00.000Z'),
          startKm: 10,
          endKm: 110,
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOne.id,
          carId: carOne.id,
          date: new Date('2026-02-01T10:00:00.000Z'),
          startKm: 50,
          endKm: 80,
        },
      ],
    });

    await prisma.receipt.createMany({
      data: [
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOne.id,
          amount: 120,
          place: 'Fuel',
          date: new Date('2026-01-05T10:00:00.000Z'),
          url: 'https://example.com/receipt-1.png',
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userTwo.id,
          amount: 50,
          place: 'Fuel',
          date: new Date('2026-01-20T10:00:00.000Z'),
          url: 'https://example.com/receipt-2.png',
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOne.id,
          amount: 30,
          place: 'Meals',
          date: new Date('2026-01-15T10:00:00.000Z'),
          url: 'https://example.com/receipt-3.png',
        },
        {
          workspaceId: workspace.id,
          categoryId: category.id,
          userId: userOne.id,
          amount: 100,
          place: 'Office Supplies',
          date: new Date('2026-02-03T10:00:00.000Z'),
          url: 'https://example.com/receipt-4.png',
        },
        {
          workspaceId: workspace.id,
          categoryId: otherCategory.id,
          userId: userOne.id,
          amount: 999,
          place: 'Other',
          date: new Date('2026-01-10T10:00:00.000Z'),
          url: 'https://example.com/receipt-5.png',
        },
      ],
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: admin.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(`/category/${category.id}/stats`)
      .send({
        startDate,
        endDate,
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body.categoryId).toBe(category.id);
    expect(response.body.startDate).toBe(startDate);
    expect(response.body.endDate).toBe(endDate);
    expect(response.body.totalReceiptAmount).toBeCloseTo(200, 5);
    expect(response.body.totalRoutes).toBe(3);
    expect(response.body.totalKm).toBeCloseTo(110, 5);
    expect(response.body.totalFuel).toBeCloseTo(9.8, 5);
    expect(response.body.receiptsByName).toEqual([
      {
        name: 'Fuel',
        totalAmount: 170,
        percentage: 85,
      },
      {
        name: 'Meals',
        totalAmount: 30,
        percentage: 15,
      },
    ]);
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
