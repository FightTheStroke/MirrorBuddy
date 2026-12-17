/**
 * @file mindmap-tree-nav.ts
 * @brief Pure tree relations behind mind map keyboard navigation.
 *
 * Markmap 1.0 keeps the map as a structured tree (ids, children) and no longer
 * stamps positional attributes on the SVG, so keyboard and screen-reader
 * semantics are derived from that tree instead of from the DOM shape.
 */

export interface NavNode {
  id: string;
  children: readonly NavNode[];
}

export interface NavEntry {
  node: NavNode;
  parent: NavNode | null;
  /** 1-based depth, as aria-level expects. */
  level: number;
  /** 1-based position among its siblings. */
  position: number;
  /** Number of siblings, itself included. */
  setSize: number;
}

export function indexTree(root: NavNode | undefined): Map<string, NavEntry> {
  const entries = new Map<string, NavEntry>();
  const visit = (node: NavNode, parent: NavNode | null, level: number, index: number) => {
    const siblings = parent ? parent.children.length : 1;
    entries.set(node.id, { node, parent, level, position: index + 1, setSize: siblings });
    node.children.forEach((child, i) => visit(child, node, level + 1, i));
  };
  if (root) visit(root, null, 1, 0);
  return entries;
}

export function siblingId(
  entries: Map<string, NavEntry>,
  id: string,
  direction: 1 | -1,
): string | null {
  const parent = entries.get(id)?.parent;
  if (!parent) return null;
  const index = parent.children.findIndex((child) => child.id === id);
  return parent.children[index + direction]?.id ?? null;
}
