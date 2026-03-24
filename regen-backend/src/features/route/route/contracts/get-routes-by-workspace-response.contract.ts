import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { BaseRouteResponseSchema } from 'src/features/route/route/contracts/get-my-routes-response.contract';

export const RouteWorkspaceResponseSchema = BaseRouteResponseSchema.extend({
  userId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  avatar: z.string().optional().nullable(),
});

export class RouteWorkspaceResponse extends createZodDto(
  RouteWorkspaceResponseSchema,
) {}
