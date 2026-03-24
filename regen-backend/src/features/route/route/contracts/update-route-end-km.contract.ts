import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const UpdateRouteEndKmRequestSchema = z.object({
  endKm: z.coerce.number().nonnegative('End km must be 0 or greater'),
});

export class UpdateRouteEndKmRequest extends createZodDto(
  UpdateRouteEndKmRequestSchema,
) {}
