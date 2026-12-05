import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://127.0.0.1:6379'),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default('1d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  SIMULATED_OTP_ENABLED: z
    .string()
    .default('true')
    .transform((v) => v === 'true'),
  SIMULATED_OTP_CODE: z.string().default('1234'),
  AWS_REGION: z.string().default('ap-south-2'),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  S3_BUCKET: z.string().default('bacride-uploads'),
  CLOUDFRONT_URL: z.string().default('https://d1ksegtiq2tb1o.cloudfront.net'),
  GOOGLE_MAPS_API_KEY: z.string().optional().default(''),
  CORS_ORIGINS: z
    .string()
    .default('http://18.60.98.148,https://18.60.98.148,http://localhost:5173,http://localhost:5174,http://localhost:5175'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};
