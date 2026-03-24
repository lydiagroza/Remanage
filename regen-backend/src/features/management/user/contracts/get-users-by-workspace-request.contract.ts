import { UserRole } from '.prisma/client';
import { createZodDto } from 'nestjs-zod';
import { generateQueryParamsSchema } from 'src/common/utils/zod-to-fields.util';
import { z } from 'zod';

export const UserWhereSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  role: z.nativeEnum(UserRole),
});

export const GetUsersByWorkspaceRequestSchema =
  generateQueryParamsSchema(UserWhereSchema).extend({
    searchValue: z.string().trim().min(1).optional(),
  });

export class GetUsersByWorkspaceRequest extends createZodDto(
  GetUsersByWorkspaceRequestSchema,
) {}
