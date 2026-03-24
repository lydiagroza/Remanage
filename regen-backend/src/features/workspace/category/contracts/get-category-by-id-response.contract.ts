import { createZodDto } from 'nestjs-zod';
import { GetCategoriesResponseSchema } from 'src/features/workspace/category/contracts/get-categories-response.contract';

export class GetCategoryByIdResponse extends createZodDto(
  GetCategoriesResponseSchema,
) {}
