import { createZodDto } from 'nestjs-zod';
import { generateQueryParamsSchema } from 'src/common/utils/zod-to-fields.util';
import { z } from 'zod';

export const RouteWhereSchema = z.object({
  userId: z.string(),
  carId: z.string(),
  categoryId: z.string(),
  startKm: z.number(),
  endKm: z.number(),
  date: z.date(),
});

export const GetMyRoutesRequestSchema = generateQueryParamsSchema(RouteWhereSchema);

export class GetMyRoutesRequest extends createZodDto(GetMyRoutesRequestSchema) {}
