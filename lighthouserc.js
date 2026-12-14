/**
 * Lighthouse CI Configuration (Accessibility + SEO gate)
 *
 * Run with (after a build): DATABASE_URL=... SESSION_SECRET=... npx --yes @lhci/cli@0.16.x autorun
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
      // No preset: performance and best-practice audits are out of scope here.
      // The gate is accessibility (blocking, every scored audit must pass,
      // plus the zero-weight Label in Name audit) and SEO.
      assertions: {
        'categories:accessibility': ['error', { minScore: 1 }],
        'label-content-name-mismatch': ['error', { minScore: 1 }],
        'color-contrast': ['error', { minScore: 1 }],
        'link-name': ['error', { minScore: 1 }],
        'heading-order': ['error', { minScore: 1 }],
        'document-title': ['error', { minScore: 1 }],
        'html-has-lang': ['error', { minScore: 1 }],
        'landmark-one-main': ['error', { minScore: 1 }],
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
      target: 'filesystem',
      outputDir: '.lighthouseci',
    },
  },
};
