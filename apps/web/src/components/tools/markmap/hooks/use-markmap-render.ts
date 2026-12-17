import { useEffect, useCallback, useRef, useState, type RefObject } from "react";
import type { Markmap } from "@markmap/view";
import { logger } from "@/lib/logger";
import {
  applyMindmapKeyboardAccessibility,
  type AccessibilitySettings,
} from "@/lib/accessibility";
import type { MindmapNode } from "../types";
import { nodesToMarkdown } from "../utils";
import {
  convertParentIdToChildren,
  detectNodeFormat,
  type FlatNode,
} from "@/lib/tools/mindmap-utils";

interface UseMarkmapRenderProps {
  svgRef: RefObject<SVGSVGElement | null> | RefObject<SVGSVGElement>;
  containerRef: RefObject<HTMLDivElement | null> | RefObject<HTMLDivElement>;
  markmapRef: RefObject<Markmap | null> | RefObject<Markmap>;
  markdown?: string;
  nodes?: MindmapNode[];
  title: string;
  settings: AccessibilitySettings;
  accessibilityMode: boolean;
}

export function useMarkmapRender({
  svgRef,
  containerRef,
  markmapRef,
  markdown,
  nodes,
  title,
  settings,
  accessibilityMode,
}: UseMarkmapRenderProps) {
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(false);
  const keyboardNavCleanupRef = useRef<(() => void) | null>(null);

  // Get the markdown content - ADR 0020: Handle both parentId and children formats
  const getMarkdownContent = useCallback((): string => {
    // Prefer pre-generated markdown if available
    if (markdown) {
      return markdown;
    }

    if (nodes && nodes.length > 0) {
      // Detect node format and convert if needed
      const format = detectNodeFormat(nodes);

      if (format === "parentId") {
        // Convert parentId format to children format for rendering
        const treeNodes = convertParentIdToChildren(nodes as FlatNode[]);
        return nodesToMarkdown(treeNodes, title);
      }

      // Already in children format or unknown (treat as children)
      return nodesToMarkdown(nodes, title);
    }

    return `# ${title}\n## No content`;
  }, [markdown, nodes, title]);

  // Generate accessible description
  const generateTextDescription = useCallback((): string => {
    if (nodes && nodes.length > 0) {
      const describeNode = (node: MindmapNode): string => {
        let desc = node.label;
        if (node.children && node.children.length > 0) {
          desc += ": " + node.children.map((c) => describeNode(c)).join(", ");
        }
        return desc;
      };
      return `${title} con i seguenti rami: ${nodes.map((n) => describeNode(n)).join("; ")}`;
    }
    return `Mappa mentale: ${title}`;
  }, [nodes, title]);

  // Render mindmap
  useEffect(() => {
    let cancelled = false;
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
        requestAnimationFrame(() => {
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
        svgRef.current.innerHTML = "";

        // Check if cancelled after async operations
        if (cancelled) return;

        // Set explicit dimensions on SVG to prevent SVGLength error
        svgRef.current.setAttribute("width", String(rect.width));
        svgRef.current.setAttribute("height", String(rect.height - 60)); // Account for toolbar

        // Lazy-load the parser and view to keep them out of the main bundle
        const [{ parse }, { Markmap: MarkmapClass }, { createMindmapTheme, mindmapFontFamily }] =
          await Promise.all([
            import("@markmap/parse"),
            import("@markmap/view"),
            import("@/lib/mindmap/markmap-theme"),
          ]);
        if (cancelled) return;

        const { root } = parse(getMarkdownContent());
        const isHighContrast = Boolean(settings.highContrast || accessibilityMode);
        const theme = createMindmapTheme({
          fontFamily: mindmapFontFamily(
            Boolean(settings.dyslexiaFont || accessibilityMode),
          ),
          largeText: Boolean(settings.largeText),
          isHighContrast,
        });

        // duration is zeroed by the view itself under prefers-reduced-motion
        const mm = MarkmapClass.create(svgRef.current, root, {
          duration: 300,
          wrapWidth: 280,
          levelGap: 100,
          siblingGap: 8,
          foldLevel: 3, // first 3 levels expanded, the rest collapsed
          zoom: true,
          pan: true,
          theme,
        });
        markmapRef.current = mm;
        if (isHighContrast) svgRef.current.style.backgroundColor = "#000000";

        // T2.10: Tab/Enter/Space/Arrow/Escape navigation on the rendered
        // nodes; the layer re-applies itself on every Markmap render.
        keyboardNavCleanupRef.current?.();
        keyboardNavCleanupRef.current = applyMindmapKeyboardAccessibility(
          svgRef.current,
          mm,
          { isHighContrast },
        );

        // Add ARIA attributes. role="tree": the SVG contains focusable
        // role="treeitem" children (see applyMindmapKeyboardAccessibility),
        // so it must not be exposed as a single flat role="img".
        svgRef.current.setAttribute("role", "tree");
        svgRef.current.setAttribute("aria-label", `Mappa mentale: ${title}`);

        // Add title and desc for screen readers
        const titleEl = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "title",
        );
        titleEl.textContent = `Mappa mentale: ${title}`;
        svgRef.current.insertBefore(titleEl, svgRef.current.firstChild);

        const descEl = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "desc",
        );
        descEl.textContent = generateTextDescription();
        svgRef.current.insertBefore(
          descEl,
          svgRef.current.firstChild?.nextSibling || null,
        );

        setRendered(true);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        setError(errorMsg);
        logger.error("MarkMap render error", { error: String(err) });
      }
    };

    renderMindmap();

    // Cleanup function - critical for React StrictMode and preventing double renders
    return () => {
      cancelled = true;
      keyboardNavCleanupRef.current?.();
      keyboardNavCleanupRef.current = null;
      if (markmapRef.current) {
        markmapRef.current.destroy();
        markmapRef.current = null;
      }
      if (svgElement) {
        svgElement.innerHTML = "";
      }
    };
  }, [
    markdown,
    nodes,
    title,
    settings.dyslexiaFont,
    settings.highContrast,
    settings.largeText,
    accessibilityMode,
    getMarkdownContent,
    generateTextDescription,
    svgRef,
    containerRef,
    markmapRef,
  ]);

  return { error, rendered };
}
