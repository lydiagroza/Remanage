import {
  FilterDataType,
  queryFilterSchema,
} from 'src/infrastructure/query-builder/query-builder.type';
import { z, ZodObject, ZodRawShape, ZodTypeAny } from 'zod';

/** Peel optional/nullable/default wrappers so the base Zod type can be detected. */
function unwrapInnerSchema(fieldSchema: ZodTypeAny): ZodTypeAny {
  let current: ZodTypeAny = fieldSchema;
  for (let depth = 0; depth < 8; depth++) {
    const unwrap = (current as { unwrap?: () => ZodTypeAny }).unwrap;
    if (typeof unwrap !== 'function') {
      break;
    }
    const next = unwrap.call(current);
    if (next === current) {
      break;
    }
    current = next;
  }
  return current;
}

export function zodToRegisterResource(
  schema: ZodObject<any>,
): Record<string, { type: FilterDataType }> {
  const shape = schema.shape;

  const fields = Object.entries(shape).reduce(
    (acc, [key, value]) => {
      const inner = unwrapInnerSchema(value as ZodTypeAny);
      let type: FilterDataType = 'string';
      if (inner instanceof z.ZodString) type = 'string';
      else if (inner instanceof z.ZodNumber) type = 'number';
      else if (inner instanceof z.ZodBoolean) type = 'boolean';
      else if (inner instanceof z.ZodDate) type = 'date';
      acc[key] = { type };
      return acc;
    },
    {} as Record<string, { type: FilterDataType }>,
  );

  return fields;
}

export const generateQueryParamsSchema = <T extends ZodRawShape>(
  schema: ZodObject<T>,
) => {
  const keys = Object.keys(schema.shape) as (keyof T)[];
  if (keys.length === 0) {
    throw new Error('Schema must have at least one key for z.enum');
  }

  // Create a partial object where each key from the schema can have queryFilterSchema
  const whereSchema = keys.reduce(
    (acc, key) => {
      acc[key] = queryFilterSchema;
      return acc;
    },
    {} as Record<keyof T, typeof queryFilterSchema>,
  );

  return z.object({
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(20).default(20),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
    where: z.object(whereSchema).partial().optional(),
  });
};
