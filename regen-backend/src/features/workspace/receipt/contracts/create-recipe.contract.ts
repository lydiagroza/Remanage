import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateRecipeRequestSchema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  place: z.string().trim().min(1, 'Place is required'),
  date: z
    .string()
    .datetime({ message: 'Date must be a valid ISO datetime' }),
  categoryId: z.string().trim().min(1, 'Category ID is required'),
});

export class CreateRecipeRequest extends createZodDto(CreateRecipeRequestSchema) {}
