import { createZodDto } from 'nestjs-zod';
import { generateQueryParamsSchema } from 'src/common/utils/zod-to-fields.util';
import { z } from 'zod';

export const ReceiptWhereSchema = z.object({
  userId: z.string(),
  categoryId: z.string(),
  amount: z.number(),
  place: z.string(),
  date: z.date(),
});

export const GetReceiptsByWorkspaceRequestSchema =
  generateQueryParamsSchema(ReceiptWhereSchema);

export class GetReceiptsByWorkspaceRequest extends createZodDto(
  GetReceiptsByWorkspaceRequestSchema,
) {}
