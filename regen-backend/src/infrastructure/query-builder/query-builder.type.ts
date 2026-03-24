import { z } from 'zod';

export type FilterDataType = 'string' | 'number' | 'date' | 'boolean';

export type FilterOperator =
  | 'equals'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'notIn';

export type SortDirection = 'asc' | 'desc';

export type FilterCondition = {
  [fieldName: string]: {
    [operator in FilterOperator]?: FilterDataType;
  };
};

export const FILTER_OPERATORS = {
  string: ['equals', 'contains', 'startsWith', 'endsWith'],
  number: ['equals', 'gt', 'gte', 'lt', 'lte'],
  date: ['equals', 'gt', 'gte', 'lt', 'lte'],
  boolean: ['equals'],
} as const;

export const stringFilterSchema = z
  .partialRecord(
    z.enum(FILTER_OPERATORS.string, { message: 'Invalid operator' }),
    z.string({ message: 'Filter value invalid. Required string' }).min(1),
  )
  .refine((value) => Object.keys(value).length === 1, {
    message: 'Exactly one string operator must be provided',
  });

export type StringFilter = z.infer<typeof stringFilterSchema>;

export const numberFilterSchema = z
  .partialRecord(
    z.enum(FILTER_OPERATORS.number, { message: 'Invalid operator' }),
    // null must be listed before coerce.number — otherwise null is coerced to 0.
    z.union([
      z.null(),
      z.coerce.number({ message: 'Filter value invalid. Required number' }),
    ]),
  )
  .refine((value) => Object.keys(value).length === 1, {
    message: 'Exactly one number operator must be provided',
  })
  .refine((value) => {
    const [op] = Object.keys(value) as [string];
    const val = value[op as keyof typeof value];
    return !(val === null && op !== 'equals');
  }, {
    message: 'Null is only allowed for the equals operator',
  });
export type NumberFilter = z.infer<typeof numberFilterSchema>;

export const dateFilterSchema = z
  .partialRecord(
    z.enum(FILTER_OPERATORS.date, { message: 'Invalid operator' }),
    z.string().datetime({
      message: 'Filter value invalid. Required ISO datetime',
    }),
  )
  .refine((value) => {
    const operators = Object.keys(value);
    if (operators.length === 1) {
      return true;
    }

    const hasValidRangePair =
      operators.length === 2 &&
      ((operators.includes('gte') && operators.includes('lte')) ||
        (operators.includes('gt') && operators.includes('lt')));

    return hasValidRangePair;
  }, {
    message:
      'Date filter must contain exactly one operator or a valid range pair (gte/lte or gt/lt)',
  });
export type DateFilter = z.infer<typeof dateFilterSchema>;

export const booleanFilterSchema = z
  .partialRecord(
    z.enum(FILTER_OPERATORS.boolean, { message: 'Invalid operator' }),
    z.coerce.boolean({ message: 'Filter value invalid. Required boolean' }),
  )
  .refine((value) => Object.keys(value).length === 1, {
    message: 'Exactly one boolean operator must be provided',
  });
export type BooleanFilter = z.infer<typeof booleanFilterSchema>;

export const queryFilterSchema = z.union([
  stringFilterSchema,
  numberFilterSchema,
  dateFilterSchema,
  booleanFilterSchema,
]);

export type QueryFilter = z.infer<typeof queryFilterSchema>;

export const queryParamsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(20),
  sortBy: z.string().optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
  where: z.record(z.string(), queryFilterSchema).optional(),
});

export type QueryParams = z.infer<typeof queryParamsSchema>;

export type PrismAvailableQueryArgs<T = any> = {
  where?: Record<string, unknown>;
  orderBy?: T; // Now accepts the specific Prisma OrderBy type
  skip?: number;
  take?: number;
};

export interface QueryResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export function createQueryResultSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: z.array(dataSchema),
    meta: z.object({
      page: z.number(),
      limit: z.number(),
      total: z.number(),
      totalPages: z.number(),
    }),
  });
}

export interface QueryBuilderConfig {
  fields: {
    [property: string]: {
      type: FilterDataType;
    };
  };
}
