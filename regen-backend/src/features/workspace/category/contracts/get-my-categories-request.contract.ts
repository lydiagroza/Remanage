import { createZodDto } from 'nestjs-zod';
import { generateQueryParamsSchema } from 'src/common/utils/zod-to-fields.util';
import { z } from 'zod';

export const CategoryWhereSchema = z.object({
  name: z.string(),
});

export const GetMyCategoriesRequestSchema =
  generateQueryParamsSchema(CategoryWhereSchema).extend({
    searchValue: z.string().trim().min(1).optional(),
  });

export class GetMyCategoriesRequest extends createZodDto(
  GetMyCategoriesRequestSchema,
) {}
