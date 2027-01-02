import { z } from 'zod';

// Existing validate-pre-deploy critical policy; optional variables remain optional.
export const criticalProductionEnv = [
  'DATABASE_URL',
  'DIRECT_URL',
  'SESSION_SECRET',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
  'ADMIN_READONLY_EMAIL',
  'ADMIN_READONLY_COOKIE_VALUE',
  'CRON_SECRET',
  'TOKEN_ENCRYPTION_KEY',
  'PII_ENCRYPTION_KEY',
  'IP_HASH_SALT',
  'AZURE_OPENAI_API_KEY',
  'AZURE_OPENAI_ENDPOINT',
  'AZURE_OPENAI_CHAT_DEPLOYMENT',
  'AZURE_OPENAI_EMBEDDING_DEPLOYMENT',
  'AZURE_OPENAI_REALTIME_ENDPOINT',
  'AZURE_OPENAI_REALTIME_API_KEY',
  'AZURE_OPENAI_REALTIME_DEPLOYMENT',
  'AZURE_OPENAI_TTS_DEPLOYMENT',
  'RESEND_API_KEY',
  'FROM_EMAIL',
  'SUPPORT_EMAIL',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
  'NEXTAUTH_URL',
  'NEXT_PUBLIC_VAPID_PUBLIC_KEY',
  'VAPID_PRIVATE_KEY',
  'VAPID_SUBJECT',
  'KV_REST_API_URL',
  'KV_REST_API_TOKEN',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PROTECTED_USERS',
  'TRIAL_BUDGET_LIMIT_EUR',
].map((name) => ({ name }));

const envName = /^[A-Za-z_][A-Za-z0-9_]*$/;
const target = z.enum(['production', 'preview', 'development']);
const metadataSchema = z
  .object({
    envs: z
      .array(
        z.object({
          key: z.string().regex(envName),
          type: z.enum(['encrypted', 'plain', 'secret', 'sensitive', 'system']),
          target: z.union([z.array(target).min(1), target]),
          gitBranch: z.string().nullish(),
          decrypted: z.literal(false).optional(),
        }),
      )
      .min(1),
  })
  .strict();

function productionMetadataNames(input: unknown): Set<string> {
  const parsed = metadataSchema.safeParse(input);
  if (!parsed.success) throw new Error('Invalid production environment metadata');
  const names = new Set<string>();
  for (const env of parsed.data.envs) {
    const targets = Array.isArray(env.target) ? env.target : [env.target];
    if (!targets.includes('production') || env.gitBranch || names.has(env.key)) {
      throw new Error('Invalid production environment scope or duplicate definition');
    }
    names.add(env.key);
  }
  return names;
}

// Optional variables the code reads; documented (commented out) in .env.example.
export const documentedOptionalEnv = [
  'ALERT_RULE_GROUP',
  'ALLOWED_ORIGINS',
  'APPLICATIONINSIGHTS_CONNECTION_STRING',
  'APP_VERSION',
  'AZURE_CLIENT_ID',
  'AZURE_CLIENT_SECRET',
  'AZURE_OPENAI_API_VERSION',
  'AZURE_OPENAI_DEPLOYMENT',
  'AZURE_OPENAI_GPT4O_DEPLOYMENT',
  'AZURE_OPENAI_GPT4O_MINI_DEPLOYMENT',
  'AZURE_OPENAI_GPT4_TURBO_DEPLOYMENT',
  'AZURE_OPENAI_GPT52_CHAT_DEPLOYMENT',
  'AZURE_OPENAI_GPT52_EDU_DEPLOYMENT',
  'AZURE_OPENAI_GPT5_CHAT_DEPLOYMENT',
  'AZURE_OPENAI_REALTIME_API_VERSION',
  'AZURE_OPENAI_REALTIME_REGION',
  'AZURE_OPENAI_RESOURCE_GROUP',
  'AZURE_OPENAI_VISION_DEPLOYMENT',
  'AZURE_SPEECH_KEY',
  'AZURE_SPEECH_REGION',
  'AZURE_SUBSCRIPTION_ID',
  'AZURE_TENANT_ID',
  'BUDGET_SENTRY_EUR',
  'BUDGET_SUPABASE_EUR',
  'BUDGET_TOTAL_EUR',
  'BUDGET_VERCEL_EUR',
  'COOKIE_SECRET',
  'ENABLE_CHAT_STREAMING',
  'ENCRYPTION_KEY',
  'FEATURE_I18N_ENABLED',
  'GOOGLE_SSO_CLIENT_ID',
  'GOOGLE_SSO_CLIENT_SECRET',
  'GRAFANA_API_KEY',
  'GRAFANA_FOLDER_ID',
  'GRAFANA_ORG_ID',
  'GRAFANA_URL',
  'HEALTH_ALLOWED_IPS',
  'HEALTH_SECRET',
  'LOG_LEVEL',
  'MAINTENANCE_MODE',
  'MICROSOFT_SSO_CLIENT_ID',
  'MICROSOFT_SSO_CLIENT_SECRET',
  'NEXT_PUBLIC_AZURE_REALTIME_TRANSCRIPTION_DEPLOYMENT',
  'NEXT_PUBLIC_OLLAMA_ENABLED',
  'NEXT_PUBLIC_SENTRY_FORCE_ENABLE',
  'NEXT_PUBLIC_SENTRY_ORG',
  'OAUTH_STATE_SECRET',
  'OLLAMA_MODEL',
  'OLLAMA_URL',
  'OPENAI_API_KEY',
  'RESEND_WEBHOOK_SECRET',
  'SENTRY_DSN',
  'SENTRY_FORCE_ENABLE',
  'STORAGE_LOCAL_PATH',
  'STORAGE_PROVIDER',
  'STRIPE_PRICE_PRO',
  'SUPABASE_CA_CERT',
  'SUPABASE_SERVICE_KEY',
  'UPSTASH_REDIS_REST_TOKEN',
  'UPSTASH_REDIS_REST_URL',
  'VOICE_TRANSPORT',
];

export function validateProductionMetadata(input: unknown): void {
  const names = productionMetadataNames(input);
  const missing = criticalProductionEnv.filter(({ name }) => !names.has(name));
  if (missing.length) {
    throw new Error(
      `Missing production environment names: ${missing.map(({ name }) => name).join(', ')}`,
    );
  }
}

export function validateSentryMetadata(input: unknown): void {
  const names = productionMetadataNames(input);
  const missing = ['SENTRY_AUTH_TOKEN', 'SENTRY_ORG', 'SENTRY_PROJECT'].filter(
    (name) => !names.has(name),
  );
  if (!names.has('NEXT_PUBLIC_SENTRY_DSN') && !names.has('SENTRY_DSN')) {
    missing.push('NEXT_PUBLIC_SENTRY_DSN or SENTRY_DSN');
  }
  if (missing.length) throw new Error(`Missing production Sentry names: ${missing.join(', ')}`);
}

export function validateProductionValues(
  input: unknown,
  buildTarget: unknown = 'production',
): string[] {
  const parsedTarget = target.safeParse(buildTarget);
  if (!parsedTarget.success) return ['Unrecognized deployment target'];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return ['Production environment is unavailable'];
  }
  const env = input as Record<string, unknown>;
  const failures = new Set<string>();
  const corrupt = (value: string) => /(?:\\[nr]|[\r\n])$/.test(value);
  for (const { name } of parsedTarget.data === 'production' ? criticalProductionEnv : []) {
    const value = env[name];
    if (typeof value !== 'string' || !value.trim() || corrupt(value)) {
      failures.add(`${name}: missing, blank, or newline-corrupted value`);
    }
  }
  // Inspect resident values only: env ls cannot prove the absence of corruption.
  for (const [name, value] of Object.entries(env)) {
    if (!envName.test(name)) {
      failures.add('Invalid environment variable name');
    } else if (typeof value === 'string' && corrupt(value)) {
      failures.add(`${name}: missing, blank, or newline-corrupted value`);
    }
  }
  return [...failures];
}
