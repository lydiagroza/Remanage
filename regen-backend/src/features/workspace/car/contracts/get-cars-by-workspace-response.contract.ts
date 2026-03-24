import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CarWorkspaceResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  plateNumber: z.string(),
  consumtion: z.number(),
  workspaceId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export class CarWorkspaceResponse extends createZodDto(
  CarWorkspaceResponseSchema,
) {}
