/**
 * ESLint Rule: require-eventsource-cleanup
 *
 * Reports `new EventSource(...)` when that instance is never closed: no
 * `.close()` on the variable or property that holds it (or an alias it is
 * copied to, such as a ref), and it is not handed back to the caller, who then
 * owns the cleanup. Closing an unrelated object does not count.
 *
 * ADR 0005, 0034: EventSource Lifecycle Management
 */
const normalize = (text) => text.replace(/\s+/g, '').replace(/\?\./g, '.');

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
    const text = (node) => normalize(context.sourceCode.getText(node));
    const created = [];
    const copies = [];
    const closed = new Set();
    const returned = new Set();

    function holderOf(node) {
      const parent = node.parent;
      if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier')
        return parent.id.name;
      if (parent.type === 'AssignmentExpression' && parent.right === node) return text(parent.left);
      return null;
    }

    function isHandedBack(node) {
      const parent = node.parent;
      return (
        parent.type === 'ReturnStatement' ||
        (parent.type === 'ArrowFunctionExpression' && parent.body === node)
      );
    }

    return {
      NewExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'EventSource') return;
        created.push({ node, holder: holderOf(node), handedBack: isHandedBack(node) });
      },
      VariableDeclarator(node) {
        if (node.id.type === 'Identifier' && node.init && node.init.type !== 'NewExpression')
          copies.push([text(node.init), node.id.name]);
      },
      AssignmentExpression(node) {
        if (node.right.type !== 'NewExpression') copies.push([text(node.right), text(node.left)]);
      },
      ReturnStatement(node) {
        if (node.argument) returned.add(text(node.argument));
      },
      ArrowFunctionExpression(node) {
        if (node.body.type !== 'BlockStatement') returned.add(text(node.body));
      },
      CallExpression(node) {
        const callee = node.callee;
        if (
          callee.type === 'MemberExpression' &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'close'
        ) {
          closed.add(text(callee.object));
        }
      },
      'Program:exit'() {
        for (const { node, holder, handedBack } of created) {
          if (handedBack) continue;
          const names = new Set(holder ? [holder] : []);
          let grew = true;
          while (grew) {
            grew = false;
            for (const [from, to] of copies) {
              if (names.has(from) && !names.has(to)) {
                names.add(to);
                grew = true;
              }
            }
          }
          const handled = [...names].some((name) => closed.has(name) || returned.has(name));
          if (!handled) context.report({ node, messageId: 'closeEventSource' });
        }
      },
    };
  },
};

export default requireEventsourceCleanup;
