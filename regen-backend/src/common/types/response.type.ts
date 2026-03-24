import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const MutationResponseSchema = z.object({
  message: z.string(),
});

export class MutationResponse extends createZodDto(MutationResponseSchema) {}
