import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const JwtPayloadSchema = z.object({
  email: z.string().email(),
  userId: z.string(),
});

export class JwtPayloadDto extends createZodDto(JwtPayloadSchema) {}
