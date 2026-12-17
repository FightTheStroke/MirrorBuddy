/**
 * @file mindmap-keyboard-nav.ts
 * @brief Keyboard + screen-reader accessibility for Markmap 1.0 mind maps — T2.10
 *
 * Markmap 1.0 draws each visible node as `<g data-key="node:<id>"
 * data-node-id="<id>">` and only folds a branch from a pointer click on its
 * circle, so a keyboard-only student (or a Motor / Cerebral Palsy profile, or
 * anyone relying on WCAG 2.1 AA keyboard operability) cannot use the map.
 *
 * This wires the keyboard onto those groups, driven by the map's own tree
 * (`target.tree`, `target.toggle(id)`) rather than by DOM positions:
 *  - Tab / Shift+Tab: browser-native, follows `tabindex="0"` in DOM order.
 *  - Enter / Space: fold or unfold the node (Ctrl/Cmd: the whole branch).
 *  - ArrowRight: unfold if folded, else move to the first child.
 *  - ArrowLeft / Escape: fold if unfolded, else move to the parent.
 *  - ArrowDown / ArrowUp: next / previous sibling.
 *  - Visible 3px focus outline (>= 3:1 contrast), adjusted for high contrast.
 *
 * Screen readers get role="treeitem" with aria-level, aria-posinset,
 * aria-setsize and aria-expanded (only on nodes that have children), updated
 * after every render. Nodes the view inserts later (unfolded branches) are
 * wired by a MutationObserver; navigation always reads the live tree and DOM.
 */

import { indexTree, siblingId, type NavNode } from './mindmap-tree-nav';

const FOCUS_OUTLINE_COLOR = '#1d4ed8'; // blue-700: >= 3:1 contrast on white and slate-900
const FOCUS_OUTLINE_COLOR_HIGH_CONTRAST = '#ffff00';
const NODE_SELECTOR = 'g[data-key^="node:"][data-node-id]';

/** The subset of the Markmap view the keyboard layer drives. */
export interface MindmapNavTarget {
  readonly tree: NavNode | undefined;
  readonly foldedIds: ReadonlySet<string>;
  toggle(id: string): void;
  expandAll?(id?: string): void;
  foldAll?(id?: string): void;
  focusNode?(id: string, options?: { animate?: boolean }): boolean;
  on?(type: 'render', listener: () => void): () => void;
}

export interface MindmapKeyboardNavOptions {
  isHighContrast?: boolean;
  /** Saved node id for a Markmap node id (undefined for the title root). */
  mindmapIdOf?: (nodeId: string) => string | undefined;
}

function labelOf(group: SVGGElement, fallback: string): string {
  const lines = Array.from(group.querySelectorAll('text')).map((text) => {
    const parts = Array.from(text.querySelectorAll('tspan')).map((span) => span.textContent ?? '');
    return (parts.length ? parts.join(' ') : (text.textContent ?? '')).trim();
  });
  return lines.join(' ').trim() || fallback;
}

/**
 * Wire keyboard navigation, a visible focus indicator and tree semantics onto
 * every rendered mind map node inside `svg`. Returns a cleanup function that
 * removes all listeners and stops observing — call it before the map is
 * destroyed or re-rendered.
 */
export function applyMindmapKeyboardAccessibility(
  svg: SVGSVGElement,
  target: MindmapNavTarget,
  options: MindmapKeyboardNavOptions = {},
): () => void {
  const outlineColor = options.isHighContrast
    ? FOCUS_OUTLINE_COLOR_HIGH_CONTRAST
    : FOCUS_OUTLINE_COLOR;

  const liveGroups = (): SVGGElement[] =>
    Array.from(svg.querySelectorAll<SVGGElement>(NODE_SELECTOR));
  const groupOf = (id: string): SVGGElement | null =>
    liveGroups().find((group) => group.getAttribute('data-node-id') === id) ?? null;

  const focusNodeId = (id: string | null | undefined): void => {
    if (!id) return;
    const group = groupOf(id);
    if (!group) return;
    group.focus();
    // Bring the node back into view when the arrow keys moved focus off-screen.
    const box = group.getBoundingClientRect();
    const view = svg.getBoundingClientRect();
    const outside =
      box.right < view.left ||
      box.left > view.right ||
      box.bottom < view.top ||
      box.top > view.bottom;
    if (view.width > 0 && outside) target.focusNode?.(id, { animate: false });
  };

  const describe = (group: SVGGElement, entries = indexTree(target.tree)): void => {
    const id = group.getAttribute('data-node-id');
    const entry = id ? entries.get(id) : undefined;
    if (!id || !entry) return;
    group.setAttribute('aria-label', labelOf(group, id));
    group.setAttribute('aria-level', String(entry.level));
    group.setAttribute('aria-posinset', String(entry.position));
    group.setAttribute('aria-setsize', String(entry.setSize));
    if (entry.node.children.length > 0) {
      group.setAttribute('aria-expanded', String(!target.foldedIds.has(id)));
    } else {
      group.removeAttribute('aria-expanded');
    }
    const saved = options.mindmapIdOf?.(id);
    if (saved !== undefined) {
      group.dataset.mindmapId = saved;
      const parentSaved = entry.parent ? options.mindmapIdOf?.(entry.parent.id) : undefined;
      if (parentSaved !== undefined) group.dataset.mindmapParent = parentSaved;
      else delete group.dataset.mindmapParent;
    }
  };

  // Track wiring per node so observer re-runs never double-bind, and so
  // cleanup can detach every listener.
  const wired = new WeakSet<SVGGElement>();
  const cleanups = new Map<SVGGElement, () => void>();

  const wireNode = (group: SVGGElement): void => {
    if (wired.has(group)) return;
    wired.add(group);

    group.setAttribute('tabindex', '0');
    group.setAttribute('role', 'treeitem');
    group.style.cursor = 'pointer';
    describe(group);

    const handleFocus = () => {
      group.style.outline = `3px solid ${outlineColor}`;
      group.style.outlineOffset = '2px';
    };
    const handleBlur = () => {
      group.style.outline = 'none';
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const id = group.getAttribute('data-node-id');
      const entries = indexTree(target.tree);
      const entry = id ? entries.get(id) : undefined;
      if (!id || !entry) return;
      const expandable = entry.node.children.length > 0;
      const folded = target.foldedIds.has(id);
      const toggle = () => {
        if (!expandable) return;
        const whole = event.ctrlKey || event.metaKey;
        if (whole && folded && target.expandAll) target.expandAll(id);
        else if (whole && !folded && target.foldAll) target.foldAll(id);
        else target.toggle(id);
      };

      switch (event.key) {
        case 'Enter':
        case ' ':
        case 'Spacebar':
          event.preventDefault();
          toggle();
          break;
        case 'ArrowRight':
          event.preventDefault();
          if (expandable && folded) toggle();
          else focusNodeId(entry.node.children[0]?.id);
          break;
        case 'ArrowLeft':
        case 'Escape':
          event.preventDefault();
          if (expandable && !folded) toggle();
          else focusNodeId(entry.parent?.id);
          break;
        case 'ArrowDown':
          event.preventDefault();
          focusNodeId(siblingId(entries, id, 1));
          break;
        case 'ArrowUp':
          event.preventDefault();
          focusNodeId(siblingId(entries, id, -1));
          break;
        default:
          break;
      }
    };

    group.addEventListener('focus', handleFocus);
    group.addEventListener('blur', handleBlur);
    group.addEventListener('keydown', handleKeyDown);
    cleanups.set(group, () => {
      group.removeEventListener('focus', handleFocus);
      group.removeEventListener('blur', handleBlur);
      group.removeEventListener('keydown', handleKeyDown);
    });
  };

  const wireAll = (): void => {
    for (const group of liveGroups()) wireNode(group);
  };
  const refreshAll = (): void => {
    const entries = indexTree(target.tree);
    for (const group of liveGroups()) describe(group, entries);
  };

  wireAll();

  // Unfolding a branch inserts new node groups under the svg.
  let observer: MutationObserver | null = null;
  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(wireAll);
    observer.observe(svg, { childList: true, subtree: true });
  }
  const unsubscribe = target.on?.('render', () => {
    wireAll();
    refreshAll();
  });

  return () => {
    observer?.disconnect();
    unsubscribe?.();
    for (const cleanup of cleanups.values()) cleanup();
    cleanups.clear();
  };
}
