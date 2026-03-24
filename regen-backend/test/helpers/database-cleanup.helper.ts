import { PrismaService } from 'src/infrastructure/prisma/prisma.service';

export async function cleanupDatabase(prismaService: PrismaService) {
  await prismaService.$executeRawUnsafe(`
    TRUNCATE TABLE
      "route_items",
      "routes",
      "cars",
      "receipts",
      "products",
      "user_categories",
      "categories",
      "users",
      "workspaces"
    RESTART IDENTITY CASCADE;
  `);
}
