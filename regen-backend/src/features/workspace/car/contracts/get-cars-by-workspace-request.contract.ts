import { createZodDto } from 'nestjs-zod';
import { generateQueryParamsSchema } from 'src/common/utils/zod-to-fields.util';
import { z } from 'zod';

export const CarWhereSchema = z.object({
  name: z.string(),
  plateNumber: z.string(),
  consumtion: z.number(),
});

export const GetCarsByWorkspaceRequestSchema =
  generateQueryParamsSchema(CarWhereSchema).extend({
    searchValue: z.string().trim().optional(),
  });

export class GetCarsByWorkspaceRequest extends createZodDto(
  GetCarsByWorkspaceRequestSchema,
) {}
