import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateRouteItemRequestSchema = z.object({
  name: z.string().trim().min(1, 'Route item name is required'),
  order: z.coerce.number().int().nonnegative('Route item order must be 0 or greater'),
});

export const CreateRouteRequestSchema = z.object({
  startKm: z.coerce.number().nonnegative('Start km must be 0 or greater'),
  date: z.string().datetime({ message: 'Date must be a valid ISO datetime' }),
  carId: z.string().trim().min(1, 'Car ID is required'),
  categoryId: z.string().trim().min(1, 'Category ID is required'),
  routeItems: z
    .array(CreateRouteItemRequestSchema)
    .min(2, 'At least 2 route items are required'),
});

export class CreateRouteRequest extends createZodDto(CreateRouteRequestSchema) {}
