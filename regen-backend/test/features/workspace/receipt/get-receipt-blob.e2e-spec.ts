import { UserRole } from '.prisma/client';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get Receipt Blob Endpoint (e2e)', () => {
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

  it('returns blob file content for receipt in current workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Blob Workspace' },
    });

    const user = await prisma.user.create({
      data: {
        email: 'receipt.blob.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Receipt',
        lastName: 'Blob',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Receipt Blob Category',
        workspaceId: workspace.id,
      },
    });

    const receipt = await prisma.receipt.create({
      data: {
        url: 'data:text/plain;base64,UkVDRUlQVC1CTE9CLUNPTlRFTlQ=',
        amount: 12.34,
        place: 'Blob Place',
        date: new Date('2026-03-19T10:00:00.000Z'),
        categoryId: category.id,
        workspaceId: workspace.id,
        userId: user.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: user.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/workspace/receipt/${receipt.id}/blob`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.headers['content-type']).toContain('text/plain');
    expect(response.text).toBe('RECEIPT-BLOB-CONTENT');
  });

  it('returns not found when receipt does not belong to current workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Blob Workspace A' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Receipt Blob Workspace B' },
    });

    const user = await prisma.user.create({
      data: {
        email: 'receipt.blob.other.workspace@example.com',
        password: hashPassword('secret123'),
        firstName: 'Receipt',
        lastName: 'Workspace',
        role: UserRole.USER,
        workspaceId: workspace.id,
      },
    });

    const otherWorkspaceUser = await prisma.user.create({
      data: {
        email: 'receipt.blob.other.workspace.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Other',
        lastName: 'Owner',
        role: UserRole.USER,
        workspaceId: otherWorkspace.id,
      },
    });

    const otherWorkspaceCategory = await prisma.category.create({
      data: {
        name: 'Other Category',
        workspaceId: otherWorkspace.id,
      },
    });

    const otherWorkspaceReceipt = await prisma.receipt.create({
      data: {
        url: 'https://mock-r2.local/receipts/blob-other.jpg',
        amount: 18.5,
        place: 'Other Place',
        date: new Date('2026-03-19T11:00:00.000Z'),
        categoryId: otherWorkspaceCategory.id,
        workspaceId: otherWorkspace.id,
        userId: otherWorkspaceUser.id,
      },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: user.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/workspace/receipt/${otherWorkspaceReceipt.id}/blob`)
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(404);

    expect(response.body.message).toBe('Receipt not found in the current workspace');
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
