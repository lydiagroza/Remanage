import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CategoryStatsReceiptByNameSchema = z.object({
  name: z.string(),
  totalAmount: z.number(),
  percentage: z.number(),
});

export const CategoryStatsResponseSchema = z.object({
  categoryId: z.string(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  totalReceiptAmount: z.number(),
  totalRoutes: z.number().int().nonnegative(),
  totalKm: z.number(),
  totalFuel: z.number(),
  receiptsByName: z.array(CategoryStatsReceiptByNameSchema),
});

export class CategoryStatsResponse extends createZodDto(
  CategoryStatsResponseSchema,
) {}
