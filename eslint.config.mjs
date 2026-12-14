import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettierConfig from "eslint-config-prettier";
import security from "eslint-plugin-security";
import jsxA11y from "eslint-plugin-jsx-a11y";
import localRules from "./eslint-local-rules/index.js";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Disable ESLint rules that conflict with Prettier formatting
  prettierConfig,
  // Security plugin - detect common security issues
  {
    plugins: {
      security,
    },
    rules: {
      // Critical security checks (errors)
      "security/detect-eval-with-expression": "error",
      "security/detect-buffer-noassert": "error",
      "security/detect-no-csrf-before-method-override": "error",
      // Warning-level checks (existing codebase has many valid patterns)
      "security/detect-non-literal-fs-filename": "warn",
      "security/detect-non-literal-require": "warn",
      "security/detect-object-injection": "off", // Too many false positives on obj[key]
      "security/detect-possible-timing-attacks": "error",
      "security/detect-unsafe-regex": "warn",
      "security/detect-child-process": "warn",
      "security/detect-non-literal-regexp": "warn",
    },
  },
  // jsx-a11y: Full WCAG accessibility rules for JSX (34 rules, recommended preset)
  // eslint-config-next only enables 6/34 rules as "warn". This enforces all recommended rules.
  // All violations fixed — enforced as "error" to prevent regressions.
  {
    files: ["apps/web/src/**/*.tsx"],
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // Scrollable regions must be keyboard-focusable (axe scrollable-region-focusable)
      "jsx-a11y/no-noninteractive-tabindex": [
        "error",
        { tags: [], roles: ["tabpanel", "region"], allowExpressionValues: true },
      ],
    },
  },
  // Scripts, dev tools, e2e, tests, public - not production code or controlled paths
  {
    files: [
      "scripts/**/*.ts",
      "tools/**/*.ts",
      "tools/**/*.mjs",
      "apps/web/e2e/**/*.ts",
      "**/*.spec.ts",
      "**/*.test.ts",
      "**/__tests__/**/*.ts",
      "apps/web/public/**/*.js",
      "apps/web/src/lib/storage/**/*.ts", // Local storage with controlled paths
    ],
    rules: {
      "security/detect-non-literal-fs-filename": "off",
      "security/detect-non-literal-regexp": "off",
    },
  },
  // Safety/content filter patterns - intentionally complex regex for security
  {
    files: [
      "apps/web/src/lib/safety/**/*patterns*.ts",
      "apps/web/src/lib/safety/jailbreak-*.ts",
      "apps/web/src/lib/safety/output-sanitizer-*.ts",
      "apps/web/src/lib/safety/versioning/*.ts",
      "apps/web/src/lib/safety/escalation/*.ts",
      "apps/web/src/lib/ai/intent-detection/**/*.ts",
      "apps/web/src/lib/ai/handoff-manager/**/*.ts",
      "apps/web/src/lib/education/frustration-detection/**/*.ts",
      "apps/web/src/lib/privacy/anonymization-service.ts",
      "apps/web/src/lib/rag/hybrid-retrieval.ts",
      "apps/web/src/components/tools/webcam-capture/hooks/use-webcam-capture.ts",
    ],
    rules: {
      "security/detect-unsafe-regex": "off", // Intentional: security patterns
      "security/detect-non-literal-regexp": "off", // Dynamic regex from controlled sources
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "apps/web/.next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "apps/web/next-env.d.ts",
    // Coverage reports, including the app's own (apps/web/coverage) written by
    // the release gate; its generated JS carries unused eslint-disable lines.
    "**/coverage/**",
    // Playwright reports (generated files)
    "**/playwright-report/**",
    "**/test-results/**",
    // Git worktree directories (local only)
    "feat/**",
    "feature/**",
    "worktrees/**",
    // Local tooling output: gitignored, but ESLint still walked into the
    // bundled Playwright trace viewer and reported thousands of errors in
    // minified vendor code, which made `npm run lint` unusable locally.
    ".gstack/**",
    // Vendored, minified pdf.js worker. It is a build artefact copied from
    // node_modules by `npm run pdf:worker` and committed so the viewer is
    // served same-origin (the CSP forbids CDN scripts). Linting vendor
    // minified output is meaningless and it is not ours to fix.
    "apps/web/public/pdf/**",
  ]),
  // Custom rules
  {
    rules: {
      // Allow unused variables prefixed with underscore
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      // ADR 0076: Prevent logger.error('msg', { error }) - Error objects serialize to {}
      "local-rules/no-logger-error-context": "error",
      // App Router only: there is no pages/ directory, so this Pages Router rule
      // can only print "Pages directory cannot be found" on every run.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  // ADR 0075: Block hardcoded cookie names - use constants from cookie-constants.ts
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      "apps/web/src/lib/auth/cookie-constants.ts", // Source of truth for cookie names
      "apps/web/src/lib/storage/migrate-session-key.ts", // sessionStorage migration, not cookies
      "apps/web/src/app/cookies/content.tsx", // Documentation page showing cookie names to users
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/no-hardcoded-cookies": "error",
    },
  },
  // CSRF Protection: Enforce csrfFetch for client-side POST/PUT/DELETE requests
  // Case-insensitive matching (catches 'post', 'POST', 'Post', etc.)
  // Only applies to client-side code (components, hooks, stores, client utils)
  // Excludes: API routes, AI providers, server utilities, scripts
  // See ADR 0078 for full documentation (formerly ADR 0053)
  {
    files: [
      "apps/web/src/components/**/*.ts",
      "apps/web/src/components/**/*.tsx",
      "apps/web/src/lib/hooks/**/*.ts",
      "apps/web/src/lib/stores/**/*.ts",
      "apps/web/src/lib/client-*.ts",
      "apps/web/src/hooks/**/*.ts",
      // Additional client-side code that makes API calls
      "apps/web/src/lib/voice/**/*.ts",
      "apps/web/src/lib/tools/**/*.ts",
      "apps/web/src/lib/safety/**/*.ts",
    ],
    ignores: [
      // WebRTC files call Azure directly (not through our API)
      "apps/web/src/lib/hooks/voice-session/webrtc-*.ts",
      // Server-side handlers that call Azure APIs directly (not our /api/*)
      "apps/web/src/lib/tools/handlers/**/*.ts",
      // Server-side only files
      "apps/web/src/lib/tools/server-*.ts",
      "apps/web/src/lib/safety/server-*.ts",
    ],
    rules: {
      "local-rules/require-csrf-fetch": "error",
    },
  },
  // Test files - allow any and Function for mocking
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "**/__tests__/**/*.ts", "**/__tests__/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unsafe-function-type": "off",
    },
  },
  // ADR 0076: Centralized Logging with Sentry Integration
  // Ban console.error/warn/log in production code - use logger/clientLogger instead
  // Server: import { logger } from '@/lib/logger'
  // Client: import { clientLogger } from '@/lib/logger/client'
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      // Logger implementations (they use console internally)
      "apps/web/src/lib/logger/**/*.ts",
      // Test files and setup
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
      "apps/web/src/test/**",
      // E2E test utilities
      "apps/web/src/e2e/**",
    ],
    rules: {
      "no-console": [
        "error",
        {
          // console.info/debug removed: use logger/clientLogger (ADR 0076).
          // time/timeEnd kept for performance profiling. assert for invariants.
          allow: ["time", "timeEnd", "assert"],
        },
      ],
    },
  },
  // ADR 0015: Block localStorage writes outside authorized files
  // Only consent, trial visitor tracking, and accessibility settings are allowed
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      // Authorized localStorage uses per ADR 0015
      "apps/web/src/lib/consent/**/*.ts", // GDPR consent management
      "apps/web/src/lib/storage/**/*.ts", // Legacy cleanup and migrations
      "apps/web/src/lib/trial/**/*.ts", // Trial visitor tracking (ADR 0056)
      "apps/web/src/components/trial/**/*.tsx", // Trial UI email capture (ADR 0056)
      "apps/web/src/lib/accessibility/**/*.ts", // Device-specific a11y settings
      "apps/web/src/app/cookies/**/*.tsx", // Cookie documentation page
      "apps/web/src/components/pwa/**/*.tsx", // PWA install banner dismissal
      "apps/web/src/lib/hooks/use-permissions.ts", // Browser permission caches
      "apps/web/src/lib/hooks/voice-session/transport-cache.ts", // WebRTC probe cache (device-specific)
      "apps/web/src/hooks/use-staging-data-filter.ts", // Dev tool: staging data toggle
      // Test files
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/no-direct-localstorage": "error",
    },
  },
  // TF-03: Block direct imports of generateEmbedding - enforce privacy-aware wrapper
  // Prevents PII leakage into vector embeddings by requiring use of privacy-aware-embedding.ts
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      "apps/web/src/lib/rag/embedding-service.ts", // Source of truth
      "apps/web/src/lib/rag/privacy-aware-embedding.ts", // Needs to import embedding-service
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/no-direct-embedding": "error",
    },
  },
  // ADR 0005, 0034: EventSource must be closed in cleanup
  // Reports `new EventSource` in a file that never calls .close() and does not hand the
  // instance back to its caller (factory), so a leaking stream cannot ship.
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      // SSE server-side implementations
      "apps/web/src/app/api/**/*.ts",
      // Test files
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/require-eventsource-cleanup": "error",
    },
  },
  // Plan 145 TF-03: Block .slice() truncation on system prompts
  // Voice prompts should use voice-prompt-builder.ts, not arbitrary truncation
  {
    files: ["apps/web/src/lib/hooks/voice-session/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "local-rules/no-arbitrary-prompt-truncation": "warn",
    },
  },
  // ADR 0075: Prefer validateAuth() over direct AUTH cookie reads in API routes
  // Only warns about AUTH_COOKIE_NAME reads, not VISITOR_COOKIE_NAME (valid for trial)
  {
    files: ["apps/web/src/app/api/**/*.ts"],
    ignores: [
      // Auth implementation files (they define validateAuth)
      "apps/web/src/app/api/auth/**/*.ts",
      // Health checks don't need auth
      "apps/web/src/app/api/health/**/*.ts",
      "apps/web/src/app/api/metrics/**/*.ts",
      // Public endpoints
      "apps/web/src/app/api/contact/**/*.ts",
      "apps/web/src/app/api/tos/**/*.ts",
      "apps/web/src/app/api/invite/request/**/*.ts",
      // Test files
      "**/*.test.ts",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/prefer-validate-auth": "error",
    },
  },
  // Local rules plugin - define once for all custom rules
  // See: eslint-local-rules/index.js for rule implementations
  {
    plugins: {
      "local-rules": { rules: localRules.rules },
    },
  },
  // i18n: Detect hardcoded Italian text in JSX - enforce translation usage
  // See ADR 0079 for i18n multi-language implementation
  // DEPRECATION: This rule is a subset of no-literal-strings-in-jsx below.
  // Once no-literal-strings-in-jsx is promoted to "error", remove this rule.
  {
    files: ["apps/web/src/**/*.tsx"],
    ignores: [
      "apps/web/src/**/*.test.tsx",
      "apps/web/src/**/__tests__/**",
    ],
    rules: {
      "local-rules/no-hardcoded-italian": "warn",
    },
  },
  // i18n: Detect ALL hardcoded literal strings in JSX (language-agnostic)
  // Complements no-hardcoded-italian (Italian-specific) with broader coverage
  {
    files: ["apps/web/src/**/*.tsx"],
    ignores: [
      "apps/web/src/**/*.test.tsx",
      "apps/web/src/**/__tests__/**",
      "apps/web/src/**/*test-utils.tsx",
    ],
    rules: {
      "local-rules/no-literal-strings-in-jsx": "warn",
    },
  },
  // ADR 0083: Prevent next-intl hooks in files outside LocaleProvider context
  // providers.tsx and root layout run BEFORE LocaleProvider is mounted
  {
    files: [
      "apps/web/src/components/providers.tsx",
      "apps/web/src/app/layout.tsx",
    ],
    rules: {
      "local-rules/no-i18n-in-providers": "error",
    },
  },
  // ADR 0091: Enforce camelCase for translation keys (no kebab-case)
  // Prevents mismatch between t("kebab-case") calls and camelCase JSON keys
  {
    files: ["apps/web/src/**/*.tsx", "apps/web/src/**/*.ts"],
    ignores: [
      "apps/web/src/**/*.test.tsx",
      "apps/web/src/**/*.test.ts",
      "apps/web/src/**/__tests__/**",
    ],
    rules: {
      "local-rules/no-kebab-case-i18n-keys": "error",
    },
  },
  // T7-02: Block missing i18n namespace keys at build time
  // Validates that all t("key") calls reference keys that exist in message files
  // NOTE: 1 false positive remains (admin.stripe is a nested object, not leaf key).
  // Escalate to "error" once the rule handles nested namespace keys correctly.
  {
    files: ["apps/web/src/**/*.tsx", "apps/web/src/**/*.ts"],
    ignores: [
      "apps/web/src/**/*.test.tsx",
      "apps/web/src/**/*.test.ts",
      "apps/web/src/**/__tests__/**",
    ],
    rules: {
      "local-rules/no-missing-i18n-keys": "warn",
    },
  },
  // ADR 0105: Detect Prisma find-then-create race conditions (P2002)
  // Warns on prisma.model.create() preceded by prisma.model.find*() in same scope
  {
    files: ["apps/web/src/**/*.ts"],
    ignores: [
      "apps/web/src/**/*.test.ts",
      "apps/web/src/**/__tests__/**",
    ],
    rules: {
      "local-rules/no-prisma-race-condition": "error",
    },
  },
  // TF-04: Detect raw Prisma queries that bypass PII encryption middleware
  // Flags $queryRaw/$executeRaw that reference PII fields (email, name, parentEmail, etc.)
  {
    files: ["apps/web/src/**/*.ts"],
    ignores: [
      "apps/web/src/**/*.test.ts",
      "apps/web/src/**/__tests__/**",
    ],
    rules: {
      "local-rules/no-plaintext-pii-storage": "error",
    },
  },
  // PII: Require emailHash (not plain email) in User/GoogleAccount find queries
  // Plain email is PII-encrypted; plaintext lookups will never match
  {
    files: ["apps/web/src/**/*.ts"],
    ignores: [
      "apps/web/src/**/*.test.ts",
      "apps/web/src/**/__tests__/**",
      "apps/web/src/lib/db/**/*.ts", // PII middleware itself
      "apps/web/src/lib/auth/**/*.ts", // Auth implementation (has legacy fallbacks)
      "apps/web/src/app/api/auth/**/*.ts", // Auth routes (emailHash + email fallback)
      "apps/web/src/lib/security/key-rotation.ts", // Needs { email: { not: null } } filter
    ],
    rules: {
      "local-rules/require-email-hash-lookup": "error",
    },
  },
  // ADR 0059: Require E2E specs to use fixtures instead of raw @playwright/test
  // Fixtures provide /api/tos mock and wall bypasses. Without them, TosGateProvider
  // blocks all pointer events, causing systematic test failures.
  {
    files: ["apps/web/e2e/**/*.spec.ts"],
    ignores: ["apps/web/e2e/fixtures/**"],
    rules: {
      "local-rules/require-e2e-fixtures": "warn",
    },
  },
  // Prefer pipe() middleware pattern over export async function in API routes
  // pipe() provides automatic error handling, Sentry, logging, and composable middleware
  {
    files: ["apps/web/src/app/api/**/route.ts"],
    ignores: [
      // Cron jobs use withCron middleware (already pipe-based)
      "apps/web/src/app/api/cron/**/*.ts",
    ],
    rules: {
      "local-rules/require-pipe-handler": "warn",
    },
  },
  // ADR 0078: Require CSRF validation in mutating API route handlers
  // POST/PUT/PATCH/DELETE endpoints must include CSRF protection:
  //   - pipe() pattern: withCSRF in middleware chain
  //   - Legacy pattern: requireCSRF() call inside handler
  // Exemptions: Cron jobs (use CRON_SECRET), webhooks (use signature verification)
  {
    files: ["apps/web/src/app/api/**/route.ts"],
    ignores: [
      // Cron jobs use CRON_SECRET for authentication
      "apps/web/src/app/api/cron/**/*.ts",
      // Webhooks use signature verification
      "apps/web/src/app/api/webhooks/**/*.ts",
    ],
    rules: {
      "local-rules/require-csrf-mutating-routes": "error",
    },
  },
  // Require complete logger mock in test files
  // Prevents "logger.X is not a function" errors from incomplete mocks
  {
    files: ["**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "local-rules/require-complete-logger-mock": "error",
    },
  },
  // Module Boundaries: enforce barrel-export-only imports for protected domains
  // Cross-module deep imports (e.g., @/lib/safety/jailbreak-detector/patterns)
  // must use the barrel export (@/lib/safety) instead.
  // Intra-module deep imports remain allowed.
  // All 465 violations fixed (Plan 136). Enforced as error to prevent regressions.
  // Use `npm run lint:boundaries` to check violations locally.
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/enforce-module-boundaries": [
        "error",
        {
          protectedModules: [
            "safety",
            "privacy",
            "ai",
            "education",
            "rag",
            "accessibility",
            "tier",
            "auth",
            "security",
            "compliance",
          ],
          // Client-only React provider, deliberately kept out of the client barrel.
          allowedSubpaths: ["auth/identity-provider"],
        },
      ],
    },
  },
  // ADR 0045: Enforce barrel paths in test mocks and dynamic imports
  // vi.mock("@/lib/auth/session-auth") must use barrel "@/lib/auth/server"
  // await import("@/lib/auth/session-auth") must also use barrel paths
  // Violations are at 0 in apps/web, so this is enforced as "error" like the source block.
  {
    files: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**/*.ts",
      "**/__tests__/**/*.tsx",
    ],
    rules: {
      "local-rules/enforce-module-boundaries": [
        "error",
        {
          protectedModules: [
            "safety",
            "privacy",
            "ai",
            "education",
            "rag",
            "accessibility",
            "tier",
            "auth",
            "security",
            "compliance",
          ],
          // Client-only React provider, deliberately kept out of the client barrel.
          allowedSubpaths: ["auth/identity-provider"],
        },
      ],
    },
  },
  // ADR 0045: Enforce dependency direction between protected modules
  // CORE (safety, security, privacy) → no imports from FEATURE or CROSS
  // FEATURE (ai, education, rag) → may import CORE only
  // CROSS (auth, tier, accessibility, compliance) → may import CORE and FEATURE
  // Auth is universal: any module may import from auth.
  // NOTE: "warn" is blocking: lint-staged and `npm run lint` (CI) both run with
  // --max-warnings 0 since the warning count reached zero (2026-12-10).
  // Kept as "warn" during baseline reduction; escalate to "error" when violations reach 0.
  // Scope: src/lib only (inter-module boundaries). src/app and src/components are consumers, not checked.
  {
    files: ["apps/web/src/lib/**/*.ts", "apps/web/src/lib/**/*.tsx"],
    ignores: [
      "**/*.test.ts",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/enforce-dependency-direction": "error",
    },
  },
  // ADR 0130: Enforce AI provider router - no direct provider imports
  // Use aiRouter from "@/lib/ai/providers/router" for automatic failover
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      "apps/web/src/lib/ai/providers/**/*.ts", // Provider implementations and router
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/no-direct-ai-provider": "error",
    },
  },
  // Prevent hardcoded Italian strings in test assertions
  // Tests should use getTranslation() from @/test/i18n-helpers
  {
    files: ["**/*.test.ts", "**/*.test.tsx"],
    ignores: [
      "**/i18n-helpers*",
      "**/i18n-check*",
    ],
    rules: {
      "local-rules/no-hardcoded-strings-in-tests": "error",
    },
  },
  // Plan 091: TODO/FIXME must reference a GitHub issue for tracking
  // Project policy is zero TODOs; this catches untracked ones at commit time
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/no-todo-without-issue": "error",
    },
  },
  // ADR 0128: Enforce media-bridge abstraction for camera/mic access
  // Raw navigator.mediaDevices breaks on Capacitor native builds
  {
    files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
    ignores: [
      "apps/web/src/lib/native/**/*.ts", // Media-bridge implementation (uses navigator.mediaDevices internally)
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/__tests__/**",
    ],
    rules: {
      "local-rules/require-native-bridge": "error",
    },
  },
]);

export default eslintConfig;
