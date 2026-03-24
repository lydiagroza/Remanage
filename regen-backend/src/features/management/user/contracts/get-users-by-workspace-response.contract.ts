import { UserRole } from '.prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const UserWorkspaceResponseSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  avatar: z.string().optional().nullable(),
  role: z.nativeEnum(UserRole),
  workspaceId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export class UserWorkspaceResponse extends createZodDto(
  UserWorkspaceResponseSchema,
) {}
