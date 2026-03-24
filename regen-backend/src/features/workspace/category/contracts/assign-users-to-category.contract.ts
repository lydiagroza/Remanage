import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const AssignUsersToCategoryRequestSchema = z.object({
  userIds: z
    .array(z.string().trim().min(1))
    .refine((userIds) => new Set(userIds).size === userIds.length, {
      message: 'Duplicate user ids are not allowed',
    }),
});

export class AssignUsersToCategoryRequest extends createZodDto(
  AssignUsersToCategoryRequestSchema,
) {}
