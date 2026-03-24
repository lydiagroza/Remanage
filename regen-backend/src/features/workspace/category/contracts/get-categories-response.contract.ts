import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const CategoryAssignedUserSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  avatar: z.string().optional().nullable(),
});

export const GetCategoriesResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  workspaceId: z.string(),
  assignedUsers: z.array(CategoryAssignedUserSchema),
  assignedUsersCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export class GetCategoriesResponse extends createZodDto(
  GetCategoriesResponseSchema,
) {}
