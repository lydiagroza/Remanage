import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateCarRequestSchema = z.object({
  name: z.string().trim().min(1, 'Car name is required'),
  plateNumber: z.string().trim().min(1, 'Plate number is required'),
  consumtion: z.coerce.number().positive('Consumtion must be greater than 0'),
});

export class CreateCarRequest extends createZodDto(CreateCarRequestSchema) {}
