import { createZodDto } from 'nestjs-zod';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import { z } from 'zod';

dayjs.extend(utc);

export const GetCategoryStatsRequestSchema = z
  .object({
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
  })
  .refine(
    (value) =>
      dayjs.utc(value.startDate).valueOf() <= dayjs.utc(value.endDate).valueOf(),
    {
      message: 'startDate must be less than or equal to endDate',
      path: ['startDate'],
    },
  );

export class GetCategoryStatsRequest extends createZodDto(
  GetCategoryStatsRequestSchema,
) {}
