import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const LoginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export class LoginRequest extends createZodDto(LoginRequestSchema) {}
