import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  NEXT_PUBLIC_APP_NAME: z.string().default('Kasbon'),
  DRIZZLE_DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/stellar_agent_b'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/stellar_agent_b'),
  STELLAR_NETWORK: z.enum(['testnet', 'public', 'futurenet']).default('testnet'),
  STELLAR_HORIZON_URL: z.string().url().default('https://horizon-testnet.stellar.org'),
  STELLAR_NETWORK_PASSPHRASE: z.string().default('Test SDF Network ; September 2015'),
  SESSION_SECRET: z.string().min(32).default('kasbon-ewa-stellar-hackathon-session-secret-32x'),
});

const parsed = envSchema.safeParse(process.env);

export const env = parsed.success
  ? parsed.data
  : ({
      NODE_ENV: 'development',
      NEXT_PUBLIC_APP_NAME: 'Kasbon',
      DRIZZLE_DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/stellar_agent_b',
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/stellar_agent_b',
      STELLAR_NETWORK: 'testnet' as const,
      STELLAR_HORIZON_URL: 'https://horizon-testnet.stellar.org',
      STELLAR_NETWORK_PASSPHRASE: 'Test SDF Network ; September 2015',
      SESSION_SECRET: 'kasbon-ewa-stellar-hackathon-session-secret-32x',
    } as z.infer<typeof envSchema>);
