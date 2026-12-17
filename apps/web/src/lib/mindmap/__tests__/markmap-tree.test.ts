import { describe, expect, it } from 'vitest';
import { buildMindmapTree } from '../markmap-tree';
import { createMindmapTheme } from '../markmap-theme';

describe('buildMindmapTree', () => {
  it('keeps saved ids, colours and plain-text labels, and disambiguates duplicate ids', () => {
    const { root, savedIds } = buildMindmapTree('<b>Title</b>', [
      { id: 'a', label: '<i>A</i>', color: '#123456', children: [{ id: 'a', label: 'dup' }] },
    ]);
    expect(root.content).toEqual([{ type: 'text', value: '<b>Title</b>' }]);
    const [a] = root.children;
    expect(a.id).toBe('a');
    expect(a.data.mindmapColor).toBe('#123456');
    expect(a.children[0].id).toBe('a~2');
    expect(savedIds.get('a~2')).toBe('a');
  });
});

type NodeArg = Parameters<ReturnType<typeof createMindmapTheme>['node']['render']>;

function strokeFor(
  settings: Parameters<typeof createMindmapTheme>[0],
  mindmapColor: unknown,
  depth = 1,
): string {
  const theme = createMindmapTheme(settings);
  const node = { id: 'n', data: { mindmapColor } } as unknown as NodeArg[0];
  const ctx = { depth, path: ['r', 'n'], hasChildren: false, folded: false, direction: 'right' } as NodeArg[2];
  const [line] = theme.node.render(node, { width: 10, height: 10 } as NodeArg[1], ctx);
  return (line as { stroke: string }).stroke;
}

describe('createMindmapTheme colours', () => {
  const normal = { fontFamily: 'x', largeText: false, isHighContrast: false };

  it('uses the saved colour over the depth palette', () => {
    expect(strokeFor(normal, '#123456')).toBe('#123456');
  });

  it('falls back to the depth palette without a saved colour', () => {
    expect(strokeFor(normal, undefined, 1)).toBe('#10b981');
  });

  it('ignores saved colours in high contrast', () => {
    expect(strokeFor({ ...normal, isHighContrast: true }, '#123456', 1)).toBe('#00ffff');
  });

  it.each(['red;background:url(x)', 'url(javascript:1)', 'var(--x)', 5])(
    'rejects the unsafe colour %s',
    (unsafe) => {
      expect(strokeFor(normal, unsafe, 1)).toBe('#10b981');
    },
  );
});

describe('createMindmapTheme', () => {
  it('scales the font for large text', () => {
    const normal = createMindmapTheme({ fontFamily: 'x', largeText: false, isHighContrast: false });
    const large = createMindmapTheme({ fontFamily: 'x', largeText: true, isHighContrast: false });
    expect(large.font.size).toBeGreaterThan(normal.font.size);
    expect(large.font.family).toBe('x');
  });
});
