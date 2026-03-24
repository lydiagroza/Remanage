import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomBytes, scryptSync } from 'crypto';
import * as request from 'supertest';
import { AppModule } from 'src/app/app.module';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { cleanupDatabase } from '../../../helpers/database-cleanup.helper';

describe('Get My Categories Endpoint (e2e)', () => {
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

  it('returns only categories assigned to authenticated user in workspace', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Main Workspace' },
    });
    const otherWorkspace = await prisma.workspace.create({
      data: { name: 'Other Workspace' },
    });

    const owner = await prisma.user.create({
      data: {
        email: 'categories.owner@example.com',
        password: hashPassword('secret123'),
        firstName: 'Categories',
        lastName: 'Owner',
        workspaceId: workspace.id,
      },
    });

    const otherUser = await prisma.user.create({
      data: {
        email: 'categories.other@example.com',
        password: hashPassword('secret123'),
        firstName: 'Other',
        lastName: 'User',
        workspaceId: workspace.id,
      },
    });

    const thirdUser = await prisma.user.create({
      data: {
        email: 'categories.third@example.com',
        password: hashPassword('secret123'),
        firstName: 'Third',
        lastName: 'User',
        workspaceId: workspace.id,
      },
    });

    const fourthUser = await prisma.user.create({
      data: {
        email: 'categories.fourth@example.com',
        password: hashPassword('secret123'),
        firstName: 'Fourth',
        lastName: 'User',
        workspaceId: workspace.id,
      },
    });

    const mine = await prisma.category.create({
      data: {
        name: 'Assigned to me',
        workspaceId: workspace.id,
      },
    });

    const assignedToOther = await prisma.category.create({
      data: {
        name: 'Assigned to other user',
        workspaceId: workspace.id,
      },
    });

    await prisma.category.create({
      data: {
        name: 'Soft deleted assigned to me',
        workspaceId: workspace.id,
        isDeleted: true,
      },
    });

    const otherWorkspaceCategory = await prisma.category.create({
      data: {
        name: 'Other workspace category',
        workspaceId: otherWorkspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: owner.id,
        categoryId: mine.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: otherUser.id,
        categoryId: mine.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: thirdUser.id,
        categoryId: mine.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: fourthUser.id,
        categoryId: mine.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: otherUser.id,
        categoryId: assignedToOther.id,
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: owner.id,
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
      .post('/category/my-categories')
      .send({})
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toEqual(
      expect.objectContaining({
        id: mine.id,
        name: mine.name,
        workspaceId: workspace.id,
        assignedUsersCount: 4,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    );
    expect(response.body[0].assignedUsers).toEqual([
      expect.objectContaining({
        id: owner.id,
        firstName: owner.firstName,
        lastName: owner.lastName,
        avatar: owner.avatar,
      }),
      expect.objectContaining({
        id: otherUser.id,
        firstName: otherUser.firstName,
        lastName: otherUser.lastName,
        avatar: otherUser.avatar,
      }),
      expect.objectContaining({
        id: thirdUser.id,
        firstName: thirdUser.firstName,
        lastName: thirdUser.lastName,
        avatar: thirdUser.avatar,
      }),
    ]);
  });

  it('applies search value for my categories by name', async () => {
    const workspace = await prisma.workspace.create({
      data: { name: 'Search Categories Workspace' },
    });

    const user = await prisma.user.create({
      data: {
        email: 'categories.search.user@example.com',
        password: hashPassword('secret123'),
        firstName: 'Search',
        lastName: 'User',
        workspaceId: workspace.id,
      },
    });

    const marketingCategory = await prisma.category.create({
      data: {
        name: 'Marketing',
        workspaceId: workspace.id,
      },
    });

    const salesCategory = await prisma.category.create({
      data: {
        name: 'Sales',
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.createMany({
      data: [
        {
          userId: user.id,
          categoryId: marketingCategory.id,
          workspaceId: workspace.id,
        },
        {
          userId: user.id,
          categoryId: salesCategory.id,
          workspaceId: workspace.id,
        },
      ],
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: user.email,
        password: 'secret123',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/category/my-categories')
      .send({
        searchValue: 'mark',
      })
      .set('Authorization', `Bearer ${loginResponse.body.jwt}`)
      .set(HEADER_KEYS.WORKSPACE_ID, workspace.id)
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].id).toBe(marketingCategory.id);
    expect(response.body[0].name).toBe(marketingCategory.name);
  });
});

function hashPassword(rawPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(rawPassword, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
