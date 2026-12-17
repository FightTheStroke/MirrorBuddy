/**
 * Markmap 1.0 theme for MirrorBuddy mind maps.
 *
 * 1.0 draws from a theme instead of patching the DOM afterwards, so fonts
 * (dyslexia / large text), high contrast and per-node colours are theme inputs.
 * Colours match the 0.18 rendering: a saved node colour wins, otherwise the
 * depth palette applies; high contrast always uses the depth palette.
 */

import { createClassicTheme } from '@markmap/render';
// d3-zoom (used by @markmap/view) needs d3-transition to add selection.interrupt();
// bundlers drop that side-effect import, so it is made explicitly here.
import 'd3-transition';

export type MarkmapTheme = ReturnType<typeof createClassicTheme>;

export interface MindmapThemeSettings {
  fontFamily: string;
  largeText: boolean;
  isHighContrast: boolean;
}

const DEFAULT_PALETTE = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
const HIGH_CONTRAST_PALETTE = ['#ffff00', '#00ffff', '#ff00ff', '#00ff00', '#ff8000'];

// The classic theme draws every branch with this variable when given one colour.
const BRANCH_COLOR = 'var(--mm-branch-0)';

// Saved colours end up in inline styles: accept hex, named and rgb()/hsl() only.
const SAFE_COLOR = /^(#[0-9a-f]{3,8}|[a-z]{3,20}|(rgb|hsl)a?\([\d\s.,%/]{1,40}\))$/i;

function recolor<T>(value: T, color: string): T {
  if (Array.isArray(value)) return value.map((item) => recolor(item, color)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, recolor(item, color)]),
    ) as T;
  }
  return (value === BRANCH_COLOR ? color : value) as T;
}

export function createMindmapTheme({
  fontFamily,
  largeText,
  isHighContrast,
}: MindmapThemeSettings): MarkmapTheme {
  const base = createClassicTheme({ color: ['#000000'] });
  const palette = isHighContrast ? HIGH_CONTRAST_PALETTE : DEFAULT_PALETTE;

  const colorOf = (data: Record<string, unknown>, depth: number): string => {
    const own = data.mindmapColor;
    if (!isHighContrast && typeof own === 'string' && SAFE_COLOR.test(own)) return own;
    return palette[depth % palette.length];
  };

  const size = largeText ? base.font.size * 1.25 : base.font.size;
  const tokens = isHighContrast
    ? { ...base.tokens, 'mm-text': '#ffffff', 'mm-bg': '#000000', 'mm-toggle-bg': '#000000' }
    : base.tokens;

  return {
    ...base,
    tokens,
    font: {
      ...base.font,
      family: fontFamily,
      size,
      lineHeight: (base.font.lineHeight / base.font.size) * size,
    },
    node: {
      ...base.node,
      render: (node, box, ctx) =>
        recolor(base.node.render(node, box, ctx), colorOf(node.data, ctx.depth)),
    },
    edge: {
      render: (from, to, ctx) =>
        recolor(base.edge.render(from, to, ctx), colorOf(ctx.target.data, ctx.node.depth)),
    },
  };
}

export function mindmapFontFamily(useDyslexiaFont: boolean): string {
  return useDyslexiaFont
    ? 'OpenDyslexic, Comic Sans MS, sans-serif'
    : 'Arial, Helvetica, sans-serif';
}
