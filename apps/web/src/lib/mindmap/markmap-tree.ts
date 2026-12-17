/**
 * Builds a Markmap 1.0 tree straight from saved mind map nodes.
 *
 * Markmap node ids ARE the saved node ids (colours, fold state and keyboard
 * focus are keyed by id), so a saved map keeps its identity when rendered.
 * Labels are plain text: no Markdown or HTML is interpreted.
 */

import type { ParseResult } from '@markmap/parse';
import type { MindmapNode } from '@/components/tools/markmap/types';

export type MarkmapTree = ParseResult['root'];

export interface MindmapTree {
  root: MarkmapTree;
  /** Markmap id -> saved node id, for every node except the title root. */
  savedIds: Map<string, string>;
}

const TITLE_ID = 'mindmap-title';

export function buildMindmapTree(title: string, nodes: MindmapNode[]): MindmapTree {
  const used = new Set<string>([TITLE_ID]);
  const savedIds = new Map<string, string>();

  const uniqueId = (id: string): string => {
    let candidate = id;
    for (let n = 2; used.has(candidate); n++) candidate = `${id}~${n}`;
    used.add(candidate);
    return candidate;
  };

  const convert = (node: MindmapNode): MarkmapTree => {
    const id = uniqueId(node.id);
    savedIds.set(id, node.id);
    return {
      id,
      type: 'listItem',
      content: [{ type: 'text', value: node.label }],
      notes: [],
      data: { mindmapId: node.id, mindmapColor: node.color },
      children: (node.children ?? []).map(convert),
    };
  };

  const root: MarkmapTree = {
    id: TITLE_ID,
    type: 'root',
    content: [{ type: 'text', value: title }],
    notes: [],
    data: {},
    children: nodes.map(convert),
  };
  return { root, savedIds };
}
