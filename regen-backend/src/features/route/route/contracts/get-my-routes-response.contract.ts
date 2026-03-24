import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { CarWorkspaceResponseSchema } from 'src/features/workspace/car/contracts/get-cars-by-workspace-response.contract';

export const RouteItemResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number().int(),
  routeId: z.string(),
  workspaceId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const BaseRouteResponseSchema = z.object({
  id: z.string(),
  startKm: z.number(),
  endKm: z.number().nullable(),
  date: z.string().datetime(),
  carId: z.string(),
  car: CarWorkspaceResponseSchema,
  workspaceId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  routeItems: z.array(RouteItemResponseSchema),
});

export const GetMyRoutesResponseSchema = BaseRouteResponseSchema;

export class GetMyRoutesResponse extends createZodDto(GetMyRoutesResponseSchema) {}
