import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const RegisterRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email format'),
  password: z.string().trim().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  workspaceId: z.string().trim().min(1, 'Workspace ID cannot be empty').optional(),
  workspaceName: z.string().trim().min(1, 'Workspace name cannot be empty').optional(),
}).refine(
  (data) => Boolean(data.workspaceId || data.workspaceName),
  {
    message: 'Either workspaceId or workspaceName must be provided',
    path: ['workspaceId'],
  },
);

export class RegisterRequest extends createZodDto(RegisterRequestSchema) {}
