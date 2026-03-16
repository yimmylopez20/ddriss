import { z } from 'zod';
import { createEnv } from '@t3-oss/env-nextjs';

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),

    // email (keep optional)
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.string().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_FROM_EMAIL: z.string().email().optional(),

    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
  },
  client: {
    NEXT_PUBLIC_APP_NAME: z.string().optional(),
    NEXT_PUBLIC_API_URL: z.string().url().optional().default('https://bodegasddrissq.site/api/api'),
    NEXT_PUBLIC_FRONTEND_URL: z.string().url().optional().default('https://bodegasddrissq.site'),
    NEXT_PUBLIC_GOOGLE_MAP_API_KEY: z.string().optional().default(''),
  },
  runtimeEnv: process.env,
});