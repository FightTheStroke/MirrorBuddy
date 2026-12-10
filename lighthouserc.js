/**
 * Lighthouse CI Configuration (SEO Focus)
 *
 * Run with (after a build): DATABASE_URL=... SESSION_SECRET=... npx --yes @lhci/cli@0.14.x autorun
 * (same CLI version the CI performance job installs; it is not a project dependency)
 */

module.exports = {
  ci: {
    collect: {
      url: [
        // Default locale (Italian) - static pages for SEO audit
        'http://localhost:3000/it/privacy',
        'http://localhost:3000/it/terms',

        // English locale (en) - static pages for SEO audit
        'http://localhost:3000/en/privacy',
        'http://localhost:3000/en/terms',

        // Spanish locale (es) - static pages for SEO audit
        'http://localhost:3000/es/privacy',
        'http://localhost:3000/es/terms',

        // Additional French locale for completeness
        'http://localhost:3000/fr/privacy',
        'http://localhost:3000/fr/terms',
      ],
      numberOfRuns: 1,
      // CI serves the downloaded standalone build; locally run `pnpm build` first.
      startServerCommand: 'npm run start',
      startServerReadyPattern: 'Ready in',
      startServerReadyTimeout: 60000,
    },
    assert: {
      // SEO Category: Target 90% for all locales (F-81)
      preset: 'lighthouse:all',
      assertions: {
        'categories:seo': ['error', { minScore: 0.9 }],

        // Core SEO checks
        'is-crawlable': 'error',
        'meta-description': 'error',
        'http-status-code': 'error',
        'robots-txt': 'warn',
        'hreflang': 'warn',
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
