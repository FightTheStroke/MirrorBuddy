// @vitest-environment node
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';
import rule from '../../eslint-local-rules/enforce-module-boundaries.js';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 2022, sourceType: 'module' } });
const options = [{ protectedModules: ['auth'], allowedSubpaths: ['auth/identity-provider'] }];
const testFile = 'apps/web/src/components/x/__tests__/x.test.ts';

tester.run('enforce-module-boundaries', rule, {
  valid: [
    {
      code: "vi.mock('@/lib/auth/identity-provider', () => ({}));",
      filename: testFile,
      options,
    },
    {
      code: "import { useClientIdentity } from '@/lib/auth/identity-provider';",
      filename: 'apps/web/src/components/x/x.ts',
      options,
    },
  ],
  invalid: [
    {
      code: "vi.mock('@/lib/auth/session-auth', () => ({}));",
      filename: testFile,
      options,
      errors: [{ messageId: 'useBarrelMock' }],
    },
    {
      code: "vi.mock('@/lib/auth/identity-provider', () => ({}));",
      filename: testFile,
      options: [{ protectedModules: ['auth'] }],
      errors: [{ messageId: 'useBarrelMock' }],
    },
  ],
});
