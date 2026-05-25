import { z } from '@/core/validation';

const envSchema = z.object({
  DB_HOST: z.string().default('localhost'),
  DB_USER: z.string().default('root'),
  DB_PASS: z.string().default(''),
  DB_NAME: z.string().default('ghazlan_net'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  CRON_SECRET: z.string().min(16, 'CRON_SECRET must be at least 16 characters').optional(),
});

let validatedEnv: z.infer<typeof envSchema> | null = null;

export function getEnv() {
  if (!validatedEnv) {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
      const errors = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('\n');
      throw new Error(`Invalid environment variables:\n${errors}`);
    }
    validatedEnv = result.data;
  }
  return validatedEnv;
}

export function requireCronSecret(request: Request) {
  const env = getEnv();
  if (!env.CRON_SECRET) {
    throw new Error('CRON_SECRET not configured — cron endpoints are disabled');
  }
  const authHeader = request.headers.get('x-cron-secret');
  const urlParam = new URL(request.url).searchParams.get('secret');
  if (authHeader !== env.CRON_SECRET && urlParam !== env.CRON_SECRET) {
    throw new Error('Invalid cron secret');
  }
}
