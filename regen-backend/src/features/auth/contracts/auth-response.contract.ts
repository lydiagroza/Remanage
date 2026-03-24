import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const AuthResponseSchema = z.object({
  jwt: z.string(),
});

export class LoginResponse extends createZodDto(AuthResponseSchema) {}
