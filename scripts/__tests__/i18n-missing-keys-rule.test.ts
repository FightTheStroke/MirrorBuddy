// @vitest-environment node
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';
import { noMissingI18nKeys } from '../../eslint-local-rules/no-missing-i18n-keys.js';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

// The rule reads apps/web/messages relative to process.cwd(); pin it to the repo root.
process.chdir(new URL('../..', import.meta.url).pathname);

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

tester.run('no-missing-i18n-keys', noMissingI18nKeys, {
  valid: [
    {
      filename: 'apps/web/src/a.tsx',
      code: `const t = useTranslations('waitlist'); const tPro = useTranslations('pro'); t('successTitle');`,
    },
    {
      filename: 'apps/web/src/b.tsx',
      code: `function A(){ const t = useTranslations('waitlist'); return t('successTitle'); }
function B(){ const t = useTranslations('pro'); return t('title'); }`,
    },
    {
      filename: 'apps/web/src/c.tsx',
      code: `async function P(){ const t = await getTranslations({ locale, namespace: 'waitlist' }); return t('successTitle'); }`,
    },
  ],
  invalid: [
    {
      filename: 'apps/web/src/d.tsx',
      code: `const t = useTranslations('waitlist'); const tPro = useTranslations('pro'); tPro('noSuchKeyXyz'); t('noSuchKeyAbc');`,
      errors: [{ messageId: 'missingKey' }, { messageId: 'missingKey' }],
    },
  ],
});
