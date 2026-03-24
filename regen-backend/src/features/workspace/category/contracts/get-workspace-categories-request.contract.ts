import { createZodDto } from 'nestjs-zod';
import { CategoryWhereSchema } from 'src/features/workspace/category/contracts/get-my-categories-request.contract';
import { generateQueryParamsSchema } from 'src/common/utils/zod-to-fields.util';

export const GetWorkspaceCategoriesRequestSchema =
  generateQueryParamsSchema(CategoryWhereSchema);

export class GetWorkspaceCategoriesRequest extends createZodDto(
  GetWorkspaceCategoriesRequestSchema,
) {}
