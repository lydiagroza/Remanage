import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const ReceiptWorkspaceResponseSchema = z.object({
  id: z.string(),
  url: z.string(),
  amount: z.number(),
  place: z.string(),
  date: z.string().datetime(),
  categoryId: z.string(),
  workspaceId: z.string(),
  userId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export class ReceiptWorkspaceResponse extends createZodDto(
  ReceiptWorkspaceResponseSchema,
) {}
