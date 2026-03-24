import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Workspace Receipts Endpoint (e2e)', () => {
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

  it('returns receipts from current workspace for manager', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Other Receipt Workspace' },
    });

    const manager = await prisma.user.create({
      data: {
        email: 'receipt.manager@example.com',
        password: hashPassword('secret123'),
        firstName: 'Receipt',
        lastName: 'Manager',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const user = await prisma.user.create({
      data: {
        email: 'receipt.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Receipt',
        lastName: 'User',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Fuel',
        workspaceId: workspace.id,
      },
    });
    const otherWorkspaceCategory = await prisma.category.create({
      data: {
        name: 'Other Fuel',
        workspaceId: otherWorkspace.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/1.jpg',
        amount: 120.45,
        place: 'Main Station',
        date: new Date('2026-03-19T10:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: user.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/2.jpg',
        amount: 80.0,
        place: 'Main Store',
        date: new Date('2026-03-19T11:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/3.jpg',
        amount: 22.3,
        place: 'Other Workspace Store',
        date: new Date('2026-03-19T12:00:00.000Z'),
        categoryId: otherWorkspaceCategory.id,
        workspaceId: otherWorkspace.id,
        userId: await createUserInWorkspace(
          prisma,
          otherWorkspace.id,
          'other.workspace.user@example.com',
        ),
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
      .post('/workspace/receipt/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    expect(
      response.body.every((receipt: any) => receipt.workspaceId === workspace.id),
    ).toBe(true);
    expect(
      response.body.some((receipt: any) => receipt.place === 'Other Workspace Store'),
    ).toBe(false);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        url: expect.any(String),
        amount: expect.any(Number),
        place: expect.any(String),
        date: expect.any(String),
        categoryId: expect.any(String),
        workspaceId: workspace.id,
        userId: expect.any(String),
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
  });

  it('applies where filter payload', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Filter Workspace' },
    });

    const manager = await prisma.user.create({
      data: {
        email: 'receipt.filter.manager@example.com',
        password: hashPassword('secret123'),
        firstName: 'Filter',
        lastName: 'Manager',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Food',
        workspaceId: workspace.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/filter-1.jpg',
        amount: 10,
        place: 'Alpha Market',
        date: new Date('2026-03-19T10:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/filter-2.jpg',
        amount: 20,
        place: 'Beta Market',
        date: new Date('2026-03-19T11:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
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
      .post('/workspace/receipt/workspace')
      .send({
        where: {
          place: {
            equals: 'Alpha Market',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].place).toBe('Alpha Market');
  });

  it('applies inclusive date range filter with gte and lte', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Date Range Workspace' },
    });

    const manager = await prisma.user.create({
      data: {
        email: 'receipt.date.range.manager@example.com',
        password: hashPassword('secret123'),
        firstName: 'Date',
        lastName: 'Range',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Travel',
        workspaceId: workspace.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/date-range-1.jpg',
        amount: 11,
        place: 'Before Range',
        date: new Date('2026-03-19T09:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/date-range-2.jpg',
        amount: 22,
        place: 'In Range',
        date: new Date('2026-03-19T10:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/date-range-3.jpg',
        amount: 33,
        place: 'After Range',
        date: new Date('2026-03-19T11:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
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
      .post('/workspace/receipt/workspace')
      .send({
        where: {
          date: {
            gte: '2026-03-19T09:30:00.000Z',
            lte: '2026-03-19T10:30:00.000Z',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].place).toBe('In Range');
  });

  it('applies strict date range filter with gt and lt', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Strict Date Range Workspace' },
    });

    const manager = await prisma.user.create({
      data: {
        email: 'receipt.strict.date.range.manager@example.com',
        password: hashPassword('secret123'),
        firstName: 'Strict',
        lastName: 'Range',
        role: UserRole.ADMIN,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Office',
        workspaceId: workspace.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/strict-range-1.jpg',
        amount: 15,
        place: 'Lower Boundary',
        date: new Date('2026-03-19T10:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/strict-range-2.jpg',
        amount: 25,
        place: 'Inside Strict Range',
        date: new Date('2026-03-19T10:30:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
      },
    });

    await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/strict-range-3.jpg',
        amount: 35,
        place: 'Upper Boundary',
        date: new Date('2026-03-19T11:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: manager.id,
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
      .post('/workspace/receipt/workspace')
      .send({
        where: {
          date: {
            gt: '2026-03-19T10:00:00.000Z',
            lt: '2026-03-19T11:00:00.000Z',
          },
        },
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].place).toBe('Inside Strict Range');
  });

  it('returns forbidden when authenticated user is not manager', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Non Manager Workspace' },
    });

    await prisma.user.create({
      data: {
        email: 'receipt.member@example.com',
        password: hashPassword('secret123'),
        firstName: 'Receipt',
        lastName: 'Member',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'receipt.member@example.com',
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/workspace/receipt/workspace')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(403);

    expect(response.body.error).toBe('Forbidden');
    expect(response.body.message).toBe('Manager access required.');
  });
});

async function createUserInWorkspace(
  prisma: PrismaService,
  workspaceId: string,
  email: string,
): Promise<string> {
  const user = await prisma.user.create({
    data: {
      email,
      password: hashPassword('secret123'),
      firstName: 'Other',
      lastName: 'Workspace',
      role: UserRole.USER,
      workspaceId,
    },
  });
  return user.id;
}

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
