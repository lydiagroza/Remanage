import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Workspace Cars Endpoint (e2e)', () => {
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

  async function loginAsAdmin(email: string, password: string) {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    return loginResponse.body.jwt as string;
  }

  it('returns all cars when searchValue is omitted', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Cars List Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'cars.list.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.car.createMany({
      data: [
        {
          name: 'Alpha',
          plateNumber: 'A-1',
          consumtion: 7,
          workspaceId: workspace.id,
        },
        {
          name: 'Beta',
          plateNumber: 'B-2',
          consumtion: 8,
          workspaceId: workspace.id,
        },
      ],
    });

    const jwt = await loginAsAdmin('cars.list.admin@example.com', 'secret123');

    const response = await request(app.getHttpServer())
      .post('/workspace/car/workspace')
      .send({
        page: 1,
        limit: 20,
      })
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    const names = response.body.map((c: { name: string }) => c.name).sort();
    expect(names).toEqual(['Alpha', 'Beta']);
  });

  it('filters by searchValue on car name (case-insensitive)', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Cars Search Name Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'cars.search.name.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.car.createMany({
      data: [
        {
          name: 'Family Van',
          plateNumber: 'SV-01',
          consumtion: 7,
          workspaceId: workspace.id,
        },
        {
          name: 'Sport Coupe',
          plateNumber: 'SV-02',
          consumtion: 8,
          workspaceId: workspace.id,
        },
      ],
    });

    const jwt = await loginAsAdmin(
      'cars.search.name.admin@example.com',
      'secret123',
    );

    const response = await request(app.getHttpServer())
      .post('/workspace/car/workspace')
      .send({
        page: 1,
        limit: 20,
        searchValue: 'VAN',
      })
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('Family Van');
  });

  it('filters by searchValue on plate number (case-insensitive)', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Cars Search Plate Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'cars.search.plate.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.car.createMany({
      data: [
        {
          name: 'One',
          plateNumber: 'AB-99-CDE',
          consumtion: 7,
          workspaceId: workspace.id,
        },
        {
          name: 'Two',
          plateNumber: 'ZZ-00-ZZZ',
          consumtion: 8,
          workspaceId: workspace.id,
        },
      ],
    });

    const jwt = await loginAsAdmin(
      'cars.search.plate.admin@example.com',
      'secret123',
    );

    const response = await request(app.getHttpServer())
      .post('/workspace/car/workspace')
      .send({
        page: 1,
        limit: 20,
        searchValue: '99-cde',
      })
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].plateNumber).toBe('AB-99-CDE');
  });

  it('returns empty array when searchValue matches nothing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Cars Search Empty Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'cars.search.empty.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    await prisma.car.create({
      data: {
        name: 'Only',
        plateNumber: 'X-1',
        consumtion: 7,
        workspaceId: workspace.id,
      },
    });

    const jwt = await loginAsAdmin(
      'cars.search.empty.admin@example.com',
      'secret123',
    );

    const response = await request(app.getHttpServer())
      .post('/workspace/car/workspace')
      .send({
        page: 1,
        limit: 20,
        searchValue: 'nomatch-xyz',
      })
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toEqual([]);
  });

  it('does not include cars from other workspaces', async () => {
    const workspaceA = await prisma.workspace.create({
      data: { name: 'Cars WS A' },
    });
    const workspaceB = await prisma.workspace.create({
      data: { name: 'Cars WS B' },
    });

    await prisma.user.create({
      data: {
        email: 'cars.ws.a.admin@example.com',
        password: hashPassword('secret123'),
        firstName: 'Cars',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        workspaceId: workspaceA.id,
      },
    });

    await prisma.car.createMany({
      data: [
        {
          name: 'In A',
          plateNumber: 'A-1',
          consumtion: 7,
          workspaceId: workspaceA.id,
        },
        {
          name: 'In B',
          plateNumber: 'B-1',
          consumtion: 8,
          workspaceId: workspaceB.id,
        },
      ],
    });

    const jwt = await loginAsAdmin('cars.ws.a.admin@example.com', 'secret123');

    const response = await request(app.getHttpServer())
      .post('/workspace/car/workspace')
      .send({
        page: 1,
        limit: 20,
        searchValue: 'In',
      })
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspaceA.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('In A');
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
