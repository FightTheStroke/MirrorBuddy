// @vitest-environment node
import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';
import rule from '../../eslint-local-rules/require-eventsource-cleanup.js';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 2022, sourceType: 'module' } });

tester.run('require-eventsource-cleanup', rule, {
  valid: [
    { code: 'useEffect(() => { const es = new EventSource(u); return () => es.close(); }, []);' },
    {
      code: 'function open() { ref.current = new EventSource(u); } function stop() { ref.current?.close(); }',
    },
    { code: 'function connect() { const es = new EventSource(u); es.onopen = f; return es; }' },
    { code: 'const make = (u) => { return new EventSource(u); };' },
    { code: 'const make = (u) => new EventSource(u);' },
    {
      code: 'function open() { const es = new EventSource(u); esRef.current = es; } function stop() { esRef.current?.close(); }',
    },
    {
      code: 'function open() { let es; es = new EventSource(u); return () => es.close(); }',
    },
  ],
  invalid: [
    {
      code: 'useEffect(() => { const es = new EventSource(u); es.onmessage = f; }, []);',
      errors: [{ messageId: 'closeEventSource' }],
    },
    {
      code: 'function open() { ref.current = new EventSource(u); }',
      errors: [{ messageId: 'closeEventSource' }],
    },
    {
      code: 'useEffect(() => { const es = new EventSource(u); const socket = connect(); return () => socket.close(); }, []);',
      errors: [{ messageId: 'closeEventSource' }],
    },
    {
      code: 'function open() { const a = new EventSource(u); const b = new EventSource(v); return () => a.close(); }',
      errors: [{ messageId: 'closeEventSource' }],
    },
  ],
});
