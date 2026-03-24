import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateCategoryRequestSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required'),
});

export class CreateCategoryRequest extends createZodDto(
  CreateCategoryRequestSchema,
) {}
