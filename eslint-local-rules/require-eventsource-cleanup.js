/**
 * ESLint Rule: require-eventsource-cleanup
 *
 * Reports `new EventSource(...)` in a file that never closes it: neither a
 * `.close()` call anywhere in the file nor a factory that hands the instance
 * back to its caller, who then owns the cleanup.
 *
 * ADR 0005, 0034: EventSource Lifecycle Management
 */
const requireEventsourceCleanup = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require EventSource instances to be closed (useEffect cleanup, abort or unmount)',
      category: 'Best Practices',
      recommended: true,
    },
    messages: {
      closeEventSource:
        'EventSource instances must call .close() in useEffect cleanup to prevent memory leaks. See ADR 0005, 0034.',
    },
    fixable: undefined,
    schema: [],
  },
  create(context) {
    const created = [];
    let closesSomething = false;

    function isReturnedToCaller(node) {
      const parent = node.parent;
      if (parent.type === 'ReturnStatement') return true;
      if (parent.type !== 'VariableDeclarator' || parent.id.type !== 'Identifier') return false;
      const name = parent.id.name;
      return context.sourceCode
        .getDeclaredVariables(parent)
        .some((variable) =>
          variable.references.some(
            (ref) =>
              ref.identifier.parent.type === 'ReturnStatement' && ref.identifier.name === name,
          ),
        );
    }

    return {
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'EventSource') {
          created.push(node);
        }
      },
      CallExpression(node) {
        const callee = node.callee;
        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'close'
        ) {
          closesSomething = true;
        }
      },
      'Program:exit'() {
        if (closesSomething) return;
        for (const node of created) {
          if (isReturnedToCaller(node)) continue;
          context.report({ node, messageId: 'closeEventSource' });
        }
      },
    };
  },
};

export default requireEventsourceCleanup;
