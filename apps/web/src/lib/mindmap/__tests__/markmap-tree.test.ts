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

describe('createMindmapTheme', () => {
  it('scales the font for large text', () => {
    const normal = createMindmapTheme({ fontFamily: 'x', largeText: false, isHighContrast: false });
    const large = createMindmapTheme({ fontFamily: 'x', largeText: true, isHighContrast: false });
    expect(large.font.size).toBeGreaterThan(normal.font.size);
    expect(large.font.family).toBe('x');
  });
});
