import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CurrentWorkspaceResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export class CurrentWorkspaceResponse extends createZodDto(
  CurrentWorkspaceResponseSchema,
) {}
