import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { ErrorOr, Result } from 'src/common/config/result-pattern.config';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BlobService } from 'src/infrastructure/storage/blob.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Create Recipe Endpoint (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let blobServiceMock: {
    uploadReceiptFile: jest.Mock<Promise<ErrorOr<string>>, [Express.Multer.File]>;
  };

  beforeAll(async () => {
    blobServiceMock = {
      uploadReceiptFile: jest
        .fn<Promise<ErrorOr<string>>, [Express.Multer.File]>()
        .mockResolvedValue(
          Result.ok('https://mock-r2.local/receipts/mock-receipt.jpg'),
        ),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(BlobService)
      .useValue(blobServiceMock)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    await cleanupDatabase(prisma);
  });

  afterEach(async () => {
    blobServiceMock.uploadReceiptFile.mockReset();
    blobServiceMock.uploadReceiptFile.mockResolvedValue(
      Result.ok('https://mock-r2.local/receipts/mock-receipt.jpg'),
    );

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

  it('creates receipt using mocked blob upload', async () => {
    const { workspace, user, category, jwt } = await setupAuthenticatedUser(prisma, app, {
      email: 'receipt.create@example.com',
    });

    const response = await request(app.getHttpServer())
      .post('/workspace/receipt')
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .field('amount', '123.45')
      .field('place', 'Mock Store')
      .field('date', '2026-03-19T10:30:00.000Z')
      .field('categoryId', category.id)
      .attach('file', Buffer.from('fake-image-content'), 'receipt.jpg')
      .expect(201);

    expect(response.body).toEqual({
      message: 'Recipe added successfully',
    });

    expect(blobServiceMock.uploadReceiptFile).toHaveBeenCalledTimes(1);
    const uploadedFile = blobServiceMock.uploadReceiptFile.mock.calls[0][0];
    expect(uploadedFile.originalname).toBe('receipt.jpg');
    expect(uploadedFile.buffer).toBeInstanceOf(Buffer);

    const persistedReceipt = await prisma.receipt.findFirst({
      where: {
        workspaceId: workspace.id,
        userId: user.id,
        categoryId: category.id,
        place: 'Mock Store',
      },
    });

    expect(persistedReceipt).not.toBeNull();
    expect(persistedReceipt?.url).toBe(
      'https://mock-r2.local/receipts/mock-receipt.jpg',
    );
    expect(persistedReceipt?.amount.toString()).toBe('123.45');
  });

  it('returns bad request when file is missing', async () => {
    const { workspace, category, jwt } = await setupAuthenticatedUser(prisma, app, {
      email: 'receipt.missing.file@example.com',
    });

    const response = await request(app.getHttpServer())
      .post('/workspace/receipt')
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .field('amount', '123.45')
      .field('place', 'Mock Store')
      .field('date', '2026-03-19T10:30:00.000Z')
      .field('categoryId', category.id)
      .expect(400);

    expect(response.body.message).toBe('Recipe file is required');
    expect(blobServiceMock.uploadReceiptFile).not.toHaveBeenCalled();
  });

  it('returns forbidden when user is not assigned to selected category', async () => {
    const { workspace, user, jwt } = await setupAuthenticatedUser(prisma, app, {
      email: 'receipt.no.assignment@example.com',
      createCategoryAssignment: false,
    });

    const unassignedCategory = await prisma.category.create({
      data: {
        name: 'Unassigned Category',
        workspaceId: workspace.id,
      },
    });

    const response = await request(app.getHttpServer())
      .post('/workspace/receipt')
      .set('Authorization', `Bearer ${jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .field('amount', '100.00')
      .field('place', 'Forbidden Store')
      .field('date', '2026-03-19T11:30:00.000Z')
      .field('categoryId', unassignedCategory.id)
      .attach('file', Buffer.from('fake-image-content'), 'receipt.jpg')
      .expect(403);

    expect(response.body.message).toBe(
      'You are not assigned to this category in this workspace',
    );
    expect(blobServiceMock.uploadReceiptFile).not.toHaveBeenCalled();

    const persistedReceipts = await prisma.receipt.findMany({
      where: { workspaceId: workspace.id, userId: user.id },
    });
    expect(persistedReceipts).toHaveLength(0);
  });

  it('returns unauthorized when jwt is missing', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Receipt Unauthorized Workspace' },
    });

    const category = await prisma.category.create({
      data: {
        name: 'Unauthorized Category',
        workspaceId: workspace.id,
      },
    });

    await request(app.getHttpServer())
      .post('/workspace/receipt')
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .field('amount', '50.00')
      .field('place', 'No Auth Store')
      .field('date', '2026-03-19T12:30:00.000Z')
      .field('categoryId', category.id)
      .attach('file', Buffer.from('fake-image-content'), 'receipt.jpg')
      .expect(401);

    expect(blobServiceMock.uploadReceiptFile).not.toHaveBeenCalled();
  });
});

async function setupAuthenticatedUser(
  prisma: PrismaService,
  app: INestApplication,
  options?: {
    email?: string;
    createCategoryAssignment?: boolean;
  },
) {
  const workspace = await prisma.workspace.create({
    data: { name: 'Receipt Workspace' },
  });

  const user = await prisma.user.create({
    data: {
      email: options?.email ?? 'receipt.user@example.com',
      password: hashPassword('secret123'),
      firstName: 'Receipt',
      lastName: 'User',
      workspaceId: workspace.id,
    },
  });

  const category = await prisma.category.create({
    data: {
      name: 'Receipt Category',
      workspaceId: workspace.id,
    },
  });

  if (options?.createCategoryAssignment !== false) {
    await prisma.userCategory.create({
      data: {
        userId: user.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });
  }

  const loginResponse = await request(app.getHttpServer())
    .post('/auth/login')
    .send({
      email: user.email,
      password: 'secret123',
    })
    .expect(201);

  return {
    workspace,
    user,
    category,
    jwt: loginResponse.body.jwt as string,
  };
}

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
