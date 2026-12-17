/**
 * Rendering hook for Interactive MarkMap
 *
 * Handles MarkMap instance creation and rendering
 */

import { useEffect, useRef, useState, RefObject, MutableRefObject } from 'react';
import type { Markmap } from '@markmap/view';
import { logger } from '@/lib/logger';
import { applyMindmapKeyboardAccessibility, type AccessibilitySettings } from '@/lib/accessibility';
import type { MindmapNode } from '../types';

export interface UseMarkmapRendererProps {
  nodes: MindmapNode[];
  title: string;
  svgRef: RefObject<SVGSVGElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  markmapRef: MutableRefObject<Markmap | null>;
  settings: AccessibilitySettings;
  accessibilityMode: boolean;
}

export function useMarkmapRenderer({
  nodes,
  title,
  svgRef,
  containerRef,
  markmapRef,
  settings,
  accessibilityMode,
}: UseMarkmapRendererProps) {
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(false);
  const keyboardNavCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    let frame: number | undefined;
    // Capture ref value for cleanup (React hooks/exhaustive-deps rule)
    const svgElement = svgRef.current;

    const renderMindmap = async () => {
      if (cancelled) return;
      if (!svgRef.current || !containerRef.current) return;

      // FIX BUG 16: Check container dimensions before rendering to prevent SVGLength error
      const container = containerRef.current;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        // Container not yet laid out, wait for next frame
        frame = requestAnimationFrame(() => {
          if (!cancelled) renderMindmap();
        });
        return;
      }

      try {
        setError(null);
        setRendered(false);

        // CRITICAL: Destroy existing markmap BEFORE clearing SVG
        // This ensures proper cleanup of event listeners and internal state
        if (markmapRef.current) {
          markmapRef.current.destroy();
          markmapRef.current = null;
        }

        // Now clear SVG content
        svgRef.current.innerHTML = '';

        if (cancelled) return;

        // Set explicit dimensions on SVG to prevent SVGLength error
        svgRef.current.setAttribute('width', String(rect.width));
        svgRef.current.setAttribute('height', String(rect.height - 60)); // Account for toolbar

        // Lazy-load the view and helpers to reduce bundle size
        const [{ Markmap: MarkmapClass }, { buildMindmapTree }, themeModule] = await Promise.all([
          import('@markmap/view'),
          import('@/lib/mindmap/markmap-tree'),
          import('@/lib/mindmap/markmap-theme'),
        ]);
        if (cancelled) return;

        const { root, savedIds } = buildMindmapTree(title, nodes);
        const isHighContrast = Boolean(settings.highContrast || accessibilityMode);
        const theme = themeModule.createMindmapTheme({
          fontFamily: themeModule.mindmapFontFamily(
            Boolean(settings.dyslexiaFont || accessibilityMode),
          ),
          largeText: Boolean(settings.largeText),
          isHighContrast,
        });

        const mm = MarkmapClass.create(svgRef.current, root, {
          duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
          wrapWidth: 280,
          levelGap: 100,
          siblingGap: 8,
          foldLevel: 3, // first 3 levels expanded, the rest collapsed
          zoom: true,
          pan: true,
          theme,
        });
        markmapRef.current = mm;
        if (isHighContrast) svgRef.current.style.backgroundColor = '#000000';

        // T2.10: Tab/Enter/Space/Arrow/Escape navigation on the rendered nodes;
        // the layer re-applies itself on every Markmap render.
        keyboardNavCleanupRef.current?.();
        keyboardNavCleanupRef.current = applyMindmapKeyboardAccessibility(svgRef.current, mm, {
          isHighContrast,
          mindmapIdOf: (id) => savedIds.get(id),
        });

        // role="tree": the SVG now contains focusable role="treeitem"
        // children (see applyMindmapKeyboardAccessibility) rather than a
        // single flat picture, so it must not be exposed as role="img".
        svgRef.current.setAttribute('role', 'tree');
        svgRef.current.setAttribute('aria-label', `Mappa mentale: ${title}`);

        setRendered(true);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        setError(errorMsg);
        logger.error('InteractiveMarkMap render error', { error: String(err) });
      }
    };

    renderMindmap();

    // Cleanup function - critical for React StrictMode and preventing double renders
    return () => {
      cancelled = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
      keyboardNavCleanupRef.current?.();
      keyboardNavCleanupRef.current = null;
      if (markmapRef.current) {
        markmapRef.current.destroy();
        markmapRef.current = null;
      }
      if (svgElement) {
        svgElement.innerHTML = '';
      }
    };
  }, [
    nodes,
    title,
    settings.dyslexiaFont,
    settings.highContrast,
    settings.largeText,
    accessibilityMode,
    svgRef,
    containerRef,
    markmapRef,
  ]);

  return {
    error,
    rendered,
  };
}
