// ============================================================================
// PRISMA CLIENT SINGLETON
// Reuses the client and its pool across module evaluations in each runtime
// Uses Prisma client with PostgreSQL driver adapter
// ============================================================================

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import { logger } from '@mirrorbuddy/logger';
import { isSupabaseUrl } from '@mirrorbuddy/utils';
import { isStagingMode } from '@mirrorbuddy/utils';
import { createPIIMiddleware } from './pii-middleware';
import { createSlowQueryMonitor } from './slow-query-monitor';
import { createTransientRetry, isTransientDatabaseError } from './transient-retry';
import {
  loadSupabaseCertificate,
  buildSslConfig,
  cleanConnectionString,
  isLocalDatabase,
} from './ssl-config';

const globalForPrisma = globalThis as typeof globalThis & {
  mirrorbuddyDatabase?: { prisma: PrismaClient; pool: Pool };
};

const isE2E = process.env.E2E_TESTS === '1';
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

// SAFETY CHECK: Auto-switch to local PostgreSQL in development
// Prevents accidental writes to production Supabase database
// Override with DEV_DATABASE_URL in .env for custom local setup
const devLocalOverride =
  !isProduction && !isE2E && !!process.env.DATABASE_URL && isSupabaseUrl(process.env.DATABASE_URL);

if (devLocalOverride) {
  logger.warn(
    '[db] Supabase URL detected in development - auto-switching to local PostgreSQL. ' +
      'Set DEV_DATABASE_URL in .env to customize.',
  );
}

// DEBUG: Log environment variables when db.ts loads (E2E only)
if (isE2E) {
  logger.info('[db.ts] E2E_TESTS=1, checking environment variables', {
    hasTestDatabaseUrl: !!testDatabaseUrl,
    hasDatabaseUrl: !!process.env.DATABASE_URL,
    testDatabaseUrlSet: testDatabaseUrl ? 'SET' : 'MISSING',
    databaseUrlSet: process.env.DATABASE_URL ? 'SET' : 'MISSING',
  });
}

const connectionString = isE2E
  ? (() => {
      if (!testDatabaseUrl) {
        throw new Error(
          'TEST_DATABASE_URL must be set when E2E_TESTS=1 to avoid using production data.',
        );
      }
      // CRITICAL: Block production Supabase URLs in E2E tests
      if (isSupabaseUrl(testDatabaseUrl)) {
        throw new Error(
          `❌ BLOCKED: E2E test attempted to use production Supabase database!\n` +
            `TEST_DATABASE_URL must be a local test database, not: ${testDatabaseUrl}\n` +
            `This prevents accidental contamination of production data.`,
        );
      }
      // Validate that connection string has credentials
      if (!testDatabaseUrl.includes('@')) {
        throw new Error(`TEST_DATABASE_URL missing credentials (no '@' found): ${testDatabaseUrl}`);
      }
      return testDatabaseUrl;
    })()
  : devLocalOverride
    ? process.env.DEV_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/mirrorbuddy'
    : process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/mirrorbuddy';

function createDatabase(): { prisma: PrismaClient; pool: Pool } {
  // Load Supabase certificate chain (ADR 0067)
  // Only remote production databases use the chain; local and E2E databases skip it,
  // so no "certificate not found" warning is logged when it is not needed.
  const needsCertificate = isProduction && !isE2E && !isLocalDatabase(connectionString);
  const supabaseCaCert = needsCertificate ? loadSupabaseCertificate() : undefined;

  // Connection pool configuration optimized for Vercel serverless (ADR 0065)
  // Serverless functions are stateless and short-lived, so we minimize idle connections
  const pool = new Pool({
    connectionString: cleanConnectionString(connectionString),
    ssl: buildSslConfig(connectionString, isE2E, isProduction, supabaseCaCert),
    max: 5, // Maximum 5 concurrent connections per serverless instance
    min: 0, // Allow all idle connections to be released
    idleTimeoutMillis: 30000, // Close idle connections after 30 seconds
    connectionTimeoutMillis: 10000, // Timeout after 10 seconds if unable to connect
  });

  // node-postgres emits 'error' on idle clients; without a listener Node turns it
  // into an uncaught exception and the serverless function dies.
  pool.on('error', (error: Error) => {
    const details = { error: error.message };
    if (isTransientDatabaseError(error)) {
      logger.warn('[db] idle database connection dropped, the pool will reconnect', details);
      return;
    }
    logger.error('[db] unexpected database pool failure', details);
  });

  // Idle timers cannot release connections while a Fluid instance is suspended.
  if (process.env.VERCEL === '1') {
    attachDatabasePool(pool);
  }

  const adapter = new PrismaPg(pool as never as ConstructorParameters<typeof PrismaPg>[0]);

  const basePrisma = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

  // ============================================================================
  // STAGING MODE MIDDLEWARE (using Prisma Client Extensions)
  // Auto-set isTestData=true for all creates in staging/preview environments
  // This prevents test data from polluting production statistics
  // ============================================================================

  // Models that have isTestData field (must be kept in sync with schema)
  // Update this list when adding/removing isTestData from models
  const MODELS_WITH_TEST_DATA_FLAG = [
    'User',
    'Conversation',
    'Message',
    'FlashcardProgress',
    'QuizResult',
    'Material',
    'SessionMetrics',
    'UserActivity',
    'TelemetryEvent',
    'StudySession',
    'FunnelEvent',
  ] as const;

  type ModelWithTestData = (typeof MODELS_WITH_TEST_DATA_FLAG)[number];

  // Create extension for staging mode auto-tagging
  const stagingExtension = basePrisma.$extends({
    name: 'staging-test-data-tagger',
    query: {
      // Apply to all models that have isTestData field
      $allModels: {
        // Intercept create operations
        async create({ model, operation: _operation, args, query }) {
          if (isStagingMode && MODELS_WITH_TEST_DATA_FLAG.includes(model as ModelWithTestData)) {
            args.data = {
              ...args.data,
              isTestData: true,
            };
          }
          return query(args);
        },
        // Intercept createMany operations
        async createMany({ model, operation: _operation2, args, query }) {
          if (isStagingMode && MODELS_WITH_TEST_DATA_FLAG.includes(model as ModelWithTestData)) {
            if (Array.isArray(args.data)) {
              args.data = args.data.map((item: Record<string, unknown>) => ({
                ...item,
                isTestData: true,
              })) as typeof args.data;
            } else {
              args.data = {
                ...args.data,
                isTestData: true,
              };
            }
          }
          return query(args);
        },
      },
    },
  });

  // ============================================================================
  // PII ENCRYPTION MIDDLEWARE (using Prisma Client Extensions)
  // Auto-encrypt/decrypt PII fields (email, names) in database operations
  // Applied after staging extension to ensure proper chaining
  // ============================================================================

  const piiMiddleware = createPIIMiddleware();
  const piiExtension = stagingExtension.$extends(piiMiddleware);

  // ============================================================================
  // SLOW QUERY MONITOR (using Prisma Client Extensions)
  // Logs queries exceeding 1s (warn) and 3s (critical) for performance monitoring
  // ============================================================================

  const slowQueryMonitor = createSlowQueryMonitor();
  const monitoredClient = piiExtension.$extends(slowQueryMonitor);

  // ============================================================================
  // TRANSIENT RETRY (using Prisma Client Extensions)
  // Applied last so it wraps the whole chain: a read that failed because the
  // database was briefly unreachable is replayed through every extension.
  // ============================================================================

  const resilientClient = monitoredClient.$extends(createTransientRetry());

  // Type assertion is safe because $extends preserves the PrismaClient interface
  return { prisma: resilientClient as unknown as PrismaClient, pool };
}

// Cache the pair atomically, before subsequent module copies can allocate a pool.
const database = (globalForPrisma.mirrorbuddyDatabase ??= createDatabase());
export const prisma = database.prisma;

// Export pool for monitoring/metrics (ADR 0067)
// Allows observability layer to track connection pool statistics
export const dbPool = database.pool;

/**
 * Check if an error is due to missing database tables (not initialized)
 */
export function isDatabaseNotInitialized(error: unknown): boolean {
  const message = String(error);
  return (
    message.includes('does not exist') || message.includes('relation') || message.includes('P2021')
  ); // Prisma error code for missing table
}

/**
 * Get a user-friendly error message for database errors
 */
export function getDatabaseErrorMessage(error: unknown): string {
  if (isDatabaseNotInitialized(error)) {
    return 'Database not initialized. Run: npx prisma migrate deploy';
  }
  return 'Database error';
}

export default prisma;
