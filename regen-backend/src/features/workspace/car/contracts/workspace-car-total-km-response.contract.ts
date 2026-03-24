import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const WorkspaceCarTotalKmResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  plateNumber: z.string(),
  consumtion: z.number(),
  totalKm: z.number(),
  averageLiterConsumed: z.number(),
});

export class WorkspaceCarTotalKmResponse extends createZodDto(
  WorkspaceCarTotalKmResponseSchema,
) {}
