import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const WorkspacePublicResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export class WorkspacePublicResponse extends createZodDto(
  WorkspacePublicResponseSchema,
) {}
