import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string(),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().optional(),
  R2_PUBLIC_BASE_URL: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    'Invalid environment variables: ' + JSON.stringify(parsed.error.format()),
  );
}

export const ENV = parsed.data;
