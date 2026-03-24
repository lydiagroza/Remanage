require('dotenv/config');

const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
const { randomBytes, scryptSync } = require('crypto');
const { sign } = require('jsonwebtoken');

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const jwtSecret = process.env.JWT_SECRET;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing in environment');
  }

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is missing in environment');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  const now = Date.now();
  const workspaceName = `Mock Workspace Upload ${now}`;
  const email = `mock.upload+${now}@example.com`;
  const password = 'MockPass123';
  const firstName = 'Mock';
  const lastName = 'Uploader';
  const categoryName = 'Mock Category Upload';
  const avatar = 'https://api.dicebear.com/9.x/initials/svg?seed=Mock%20Uploader';

  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  const storedPassword = `${salt}:${hash}`;

  try {
    const workspace = await prisma.workspace.create({
      data: { name: workspaceName },
    });

    const user = await prisma.user.create({
      data: {
        email,
        password: storedPassword,
        firstName,
        lastName,
        avatar,
        workspaceId: workspace.id,
        role: 'ADMIN',
      },
    });

    const category = await prisma.category.create({
      data: {
        name: categoryName,
        workspaceId: workspace.id,
      },
    });

    await prisma.userCategory.create({
      data: {
        userId: user.id,
        categoryId: category.id,
        workspaceId: workspace.id,
      },
    });

    const token = sign({ userId: user.id, email: user.email }, jwtSecret, {
      expiresIn: '7d',
    });

    const result = {
      workspace: {
        id: workspace.id,
        name: workspace.name,
      },
      user: {
        id: user.id,
        email: user.email,
        password,
      },
      category: {
        id: category.id,
        name: category.name,
      },
      token,
    };

    console.log(JSON.stringify(result, null, 2));
    console.log('\nUpload example:');
    console.log(
      `curl -X POST "http://localhost:3000/workspace/receipt/recipe" ` +
        `-H "Authorization: Bearer ${token}" ` +
        `-H "x-workspace-id: ${workspace.id}" ` +
        `-F "file=@/absolute/path/to/receipt.jpg" ` +
        `-F "amount=123.45" ` +
        `-F "place=Mock Store" ` +
        `-F "date=2026-03-19T10:30:00.000Z" ` +
        `-F "categoryId=${category.id}"`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
