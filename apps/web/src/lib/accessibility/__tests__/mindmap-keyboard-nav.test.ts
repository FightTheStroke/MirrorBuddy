/**
 * T2.10 — keyboard-only navigation for Markmap 1.0 mind maps.
 *
 * Markmap 1.0 renders nodes as <g data-key="node:id" data-node-id="id"> and
 * folds a branch through `mm.toggle(id)`. These tests model that DOM plus a
 * fake view (tree, folded set, toggle) and verify a keyboard-only user can Tab
 * to every node and that Enter/Space/Arrow/Escape drive the same toggle a
 * pointer click would, with tree semantics for screen readers.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { applyMindmapKeyboardAccessibility, type MindmapNavTarget } from '../mindmap-keyboard-nav';

const SVG_NS = 'http://www.w3.org/2000/svg';

const tree = {
  id: 'root',
  children: [
    { id: 'a', children: [{ id: 'a1', children: [] }] },
    { id: 'b', children: [{ id: 'b1', children: [] }] },
  ],
};
const labels: Record<string, string> = {
  root: 'Root',
  a: 'Branch A',
  a1: 'Leaf A1',
  b: 'Branch B',
  b1: 'Leaf B1',
};

function makeGroup(svg: SVGSVGElement, id: string): SVGGElement {
  const g = document.createElementNS(SVG_NS, 'g') as SVGGElement;
  g.setAttribute('data-key', `node:${id}`);
  g.setAttribute('data-node-id', id);
  const text = document.createElementNS(SVG_NS, 'text');
  const span1 = document.createElementNS(SVG_NS, 'tspan');
  span1.textContent = labels[id].split(' ')[0];
  const span2 = document.createElementNS(SVG_NS, 'tspan');
  span2.textContent = labels[id].split(' ').slice(1).join(' ');
  text.append(span1, span2);
  g.appendChild(text);
  svg.appendChild(g);
  return g;
}

/** Branch B starts folded, so its child is not drawn. */
function buildMap() {
  const svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement;
  document.body.appendChild(svg);
  const groups = Object.fromEntries(
    ['root', 'a', 'a1', 'b'].map((id) => [id, makeGroup(svg, id)]),
  ) as Record<string, SVGGElement>;
  const renderListeners = new Set<() => void>();
  const folded = new Set<string>(['b']);
  const target: MindmapNavTarget = {
    tree,
    foldedIds: folded,
    toggle: vi.fn((id: string) => {
      if (folded.has(id)) folded.delete(id);
      else folded.add(id);
      renderListeners.forEach((listener) => listener());
    }),
    expandAll: vi.fn(),
    foldAll: vi.fn(),
    on: (_type, listener) => {
      renderListeners.add(listener);
      return () => renderListeners.delete(listener);
    },
  };
  return { svg, groups, target, folded };
}

const press = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }));

describe('applyMindmapKeyboardAccessibility', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('makes every node Tab-reachable with tree semantics for screen readers', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    for (const g of Object.values(groups)) {
      expect(g.getAttribute('tabindex')).toBe('0');
      expect(g.getAttribute('role')).toBe('treeitem');
    }
    expect(groups.a1.getAttribute('aria-label')).toBe('Leaf A1');
    expect(groups.root.getAttribute('aria-level')).toBe('1');
    expect(groups.a1.getAttribute('aria-level')).toBe('3');
    expect(groups.b.getAttribute('aria-posinset')).toBe('2');
    expect(groups.b.getAttribute('aria-setsize')).toBe('2');
    expect(groups.a.getAttribute('aria-expanded')).toBe('true');
    expect(groups.b.getAttribute('aria-expanded')).toBe('false');
    expect(groups.a1.hasAttribute('aria-expanded')).toBe(false);
  });

  it('reaches and activates a node via Tab + Enter — no mouse involved', async () => {
    const user = userEvent.setup();
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    await user.tab();
    expect(document.activeElement).toBe(groups.root);
    await user.tab();
    expect(document.activeElement).toBe(groups.a);
    await user.keyboard('[Enter]');
    expect(target.toggle).toHaveBeenCalledWith('a');
    await user.keyboard(' ');
    expect(target.toggle).toHaveBeenCalledTimes(2);
  });

  it('keeps aria-expanded in step with the map after a toggle', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.b, 'Enter');
    expect(groups.b.getAttribute('aria-expanded')).toBe('true');
    press(groups.b, 'Enter');
    expect(groups.b.getAttribute('aria-expanded')).toBe('false');
  });

  it('never toggles a leaf', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.a1, 'Enter');
    expect(target.toggle).not.toHaveBeenCalled();
  });

  it('Ctrl/Cmd+Enter folds or unfolds the whole branch', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.b, 'Enter', { ctrlKey: true });
    expect(target.expandAll).toHaveBeenCalledWith('b');
    press(groups.a, 'Enter', { metaKey: true });
    expect(target.foldAll).toHaveBeenCalledWith('a');
    expect(target.toggle).not.toHaveBeenCalled();
  });

  it('gives keyboard focus a visible 3px outline, high-contrast safe (WCAG 2.1 AA)', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);
    groups.root.dispatchEvent(new FocusEvent('focus'));
    expect(groups.root.style.outline).toContain('3px solid');
    groups.root.dispatchEvent(new FocusEvent('blur'));
    expect(groups.root.style.outline).toBe('none');

    const high = buildMap();
    applyMindmapKeyboardAccessibility(high.svg, high.target, { isHighContrast: true });
    high.groups.root.dispatchEvent(new FocusEvent('focus'));
    expect(high.groups.root.style.outline).toContain('#ffff00');
  });

  it('ArrowRight unfolds a folded node, else moves to its first child', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.b, 'ArrowRight');
    expect(target.toggle).toHaveBeenCalledWith('b');
    press(groups.a, 'ArrowRight');
    expect(document.activeElement).toBe(groups.a1);
  });

  it('ArrowLeft / Escape fold an open node, else move to the parent', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.a, 'Escape');
    expect(target.toggle).toHaveBeenCalledWith('a');
    press(groups.a1, 'ArrowLeft');
    expect(document.activeElement).toBe(groups.a);
    press(groups.b, 'ArrowLeft');
    expect(document.activeElement).toBe(groups.root);
  });

  it('ArrowDown / ArrowUp move between siblings and stop at the ends', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.a, 'ArrowDown');
    expect(document.activeElement).toBe(groups.b);
    press(groups.b, 'ArrowDown');
    expect(document.activeElement).toBe(groups.b);
    press(groups.b, 'ArrowUp');
    expect(document.activeElement).toBe(groups.a);
  });

  it('exposes saved ids and parents for nodes that map to a saved node', () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target, {
      mindmapIdOf: (id) => (id === 'root' ? undefined : `saved-${id}`),
    });

    expect(groups.root.dataset.mindmapId).toBeUndefined();
    expect(groups.a1.dataset.mindmapId).toBe('saved-a1');
    expect(groups.a1.dataset.mindmapParent).toBe('saved-a');
    expect(groups.a.dataset.mindmapParent).toBeUndefined();
  });

  it('wires nodes inserted after unfolding (markmap draws children lazily)', async () => {
    const { svg, groups, target } = buildMap();
    applyMindmapKeyboardAccessibility(svg, target);

    press(groups.b, 'Enter');
    const child = makeGroup(svg, 'b1');
    await new Promise((r) => setTimeout(r, 0));

    expect(child.getAttribute('tabindex')).toBe('0');
    expect(child.getAttribute('role')).toBe('treeitem');
    expect(child.getAttribute('aria-label')).toBe('Leaf B1');
    press(groups.b, 'ArrowRight');
    expect(document.activeElement).toBe(child);
  });

  it('cleanup removes listeners and stops wiring later nodes', async () => {
    const { svg, groups, target } = buildMap();
    const cleanup = applyMindmapKeyboardAccessibility(svg, target);
    cleanup();

    press(groups.root, 'Enter');
    expect(target.toggle).not.toHaveBeenCalled();
    const child = makeGroup(svg, 'b1');
    await new Promise((r) => setTimeout(r, 0));
    expect(child.getAttribute('tabindex')).toBeNull();
  });
});
