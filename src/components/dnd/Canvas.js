"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { draggable, dropTargetForElements, monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/reorder";
import { attachClosestEdge, extractClosestEdge } from "@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge";
import { getReorderDestinationIndex } from "@atlaskit/pragmatic-drag-and-drop-hitbox/util/get-reorder-destination-index";
import { triggerPostMoveFlash } from "@atlaskit/pragmatic-drag-and-drop-flourish/trigger-post-move-flash";
import { Blocks as B } from "@/lib/regex/blocks";
import { buildRegex } from "@/lib/regex/builder";

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function rekeyDeep(block) {
  const copy = { ...block, id: newId() };
  if (Array.isArray(block.children)) {
    copy.children = block.children.map(rekeyDeep);
  }
  if (Array.isArray(block.assertion)) {
    copy.assertion = block.assertion.map(rekeyDeep);
  }
  if (Array.isArray(block.options)) {
    copy.options = block.options.map((opt) => opt.map(rekeyDeep));
  }
  return copy;
}

function rekeyBlocks(blocks) {
  return (blocks || []).map(rekeyDeep);
}

function BlockChip({ block, onRemove }) {
  const color = useMemo(() => {
    switch (block.kind) {
      case "literal": return "#E3F2FD";
      case "digit": return "#E8F5E9";
      case "word": return "#FFF3E0";
      case "whitespace": return "#F3E5F5";
      case "any": return "#FCE4EC";
      case "group": return "#E0F7FA";
      default: return "#ECEFF1";
    }
  }, [block.kind]);
  return (
    <span
      className="canvas-chip relative group rounded-md px-2 py-1 pr-6 text-xs border border-black/10 dark:border-white/10 text-slate-800 shadow-sm hover:shadow transition-transform duration-150 will-change-transform select-none"
      style={{ backgroundColor: color }}
      data-id={block.id}
    >
      {block.kind}
      <button
        type="button"
        aria-label="Remove"
        className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition bg-black/60 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px]"
        onPointerDown={(e) => { e.stopPropagation(); }}
        onMouseDown={(e) => { e.stopPropagation(); }}
        onClick={(e) => { e.stopPropagation(); onRemove(block.id); }}
      >
        ×
      </button>
    </span>
  );
}

export default function Canvas({ blocks, setBlocks, onAddBlocks, onClear }) {
  const ref = useRef(null);
  const listRef = useRef(null);
  const [hover, setHover] = useState(null); // { index: number, edge: 'left'|'right' }
  const [isOverContainer, setIsOverContainer] = useState(false);
  const hoverRef = useRef(null);
  const lastEdgeChangeTs = useRef(0);

  // Ensure any insertion indicator is cleared after a successful reorder/insert
  useEffect(() => {
    setHover(null);
    setIsOverContainer(false);
  }, [blocks]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Allow dropping from palette onto empty canvas (append)
    const cleanupContainer = dropTargetForElements({
      element: el,
      onDrop({ source, location }) {
        const data = source.data;
        if (data?.type === "palette-item" && location.current.dropTargets.length === 1) {
          const added = rekeyBlocks(data.blocks);
          setBlocks((prev) => [...prev, ...added]);
          // flourish on first added
          queueMicrotask(() => {
            const first = added[0];
            if (!first) return;
            const target = el.querySelector(`.canvas-chip[data-id="${first.id}"]`);
            if (target) triggerPostMoveFlash(target);
          });
        }
      },
    });

    // Global monitor for closest-edge reorder calculations
    const cleanupMonitor = monitorForElements({
      onDrag({ location, source }) {
        const targets = location.current.dropTargets;
        const chipRecord = targets.find((t) => t.element.classList.contains("canvas-chip"));
        if (chipRecord) {
          const indexOfTarget = Number(chipRecord.element.getAttribute("data-index"));
          const edge = extractClosestEdge(chipRecord.data) || "left";
          const now = performance.now();
          const prev = hoverRef.current;
          const next = { index: indexOfTarget, edge };
          // Hysteresis: if flipping edges on same chip too fast, keep previous
          if (
            prev &&
            prev.index === next.index &&
            prev.edge !== next.edge &&
            now - lastEdgeChangeTs.current < 120
          ) {
            // keep prev; do not update
          } else {
            if (!prev || prev.index !== next.index || prev.edge !== next.edge) {
              hoverRef.current = next;
              lastEdgeChangeTs.current = now;
              setHover(next);
            }
          }
          if (isOverContainer) setIsOverContainer(false);
        } else {
          // over container only
          if (hoverRef.current) {
            hoverRef.current = null;
            setHover(null);
          }
          const overContainer = Boolean(targets.find((t) => t.element === ref.current));
          // Highlight container only for palette drags to avoid flicker during reorder
          const shouldHighlight = overContainer && source.data?.type === "palette-item";
          if (isOverContainer !== shouldHighlight) setIsOverContainer(shouldHighlight);
        }
      },
      onDrop({ location, source }) {
        const targets = location.current.dropTargets;
        if (!targets.length) return;
        const src = source.data;

        // Reordering within canvas relative to a chip
        if (src?.type === "canvas-item") {
          const startIndex = src.index;
          const chipRecord = targets.find((t) => t.element.classList.contains("canvas-chip"));
          if (!chipRecord) return;
          const indexOfTarget = Number(chipRecord.element.getAttribute("data-index"));
          const closestEdge = extractClosestEdge(chipRecord.data);

          const finishIndex = getReorderDestinationIndex({
            startIndex,
            indexOfTarget,
            closestEdgeOfTarget: closestEdge,
            axis: "horizontal",
          });

          if (typeof finishIndex !== "number") return;

          setBlocks((prev) => {
            const next = reorder({ list: prev, startIndex, finishIndex });
            return next;
          });

          // flourish on moved element at its new position
          queueMicrotask(() => {
            const chip = listRef.current?.querySelector(`.canvas-chip[data-index="${finishIndex}"]`);
            if (chip) triggerPostMoveFlash(chip);
          });
          return;
        }

        // Insert palette item before/after a chip using closest-edge
        if (src?.type === "palette-item") {
          const chipRecord = targets.find((t) => t.element.classList.contains("canvas-chip"));
          // If not over a chip, let container handler take it
          if (!chipRecord) return;
          const added = rekeyBlocks(src.blocks);
          const indexOfTarget = Number(chipRecord.element.getAttribute("data-index"));
          const edge = extractClosestEdge(chipRecord.data);
          const insertIndex = edge === "right" ? indexOfTarget + 1 : indexOfTarget;
          setBlocks((prev) => {
            const next = prev.slice();
            next.splice(insertIndex, 0, ...added);
            return next;
          });
          queueMicrotask(() => {
            const first = added[0];
            if (!first) return;
            const chip = listRef.current?.querySelector(`.canvas-chip[data-id="${first.id}"]`);
            if (chip) triggerPostMoveFlash(chip);
          });
        }
        hoverRef.current = null;
        setHover(null);
        setIsOverContainer(false);
      },
    });

    return () => combine(cleanupContainer, cleanupMonitor)();
  }, [setBlocks]);

  // Make chips draggable and targets for reordering
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl) return;

    const chipNodes = Array.from(listEl.querySelectorAll(".canvas-chip"));

    const cleanups = [];

    chipNodes.forEach((node, index) => {
      node.setAttribute("data-index", String(index));

      // Make draggable within canvas
      cleanups.push(
        draggable({
          element: node,
          getInitialData: () => ({ type: "canvas-item", index }),
        })
      );

      // Make as a drop target to insert before this node
      cleanups.push(
        dropTargetForElements({
          element: node,
          getData: ({ input, element }) => {
            const data = { type: "chip", index };
            try {
              if (!element) return data;
              return attachClosestEdge({ element, input, data });
            } catch {
              return data;
            }
          },
          // No onDrop here; handled centrally in monitor to avoid double-processing
        })
      );
    });

    return () => cleanups.forEach((fn) => fn());
  }, [blocks, setBlocks]);

  const preview = useMemo(() => buildRegex("javascript", blocks), [blocks]);

  return (
    <section ref={ref} className={`min-h-[220px] rounded-lg border border-dashed ${isOverContainer ? "border-blue-400" : "border-black/15 dark:border-white/20"} bg-white/40 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-3 transition-colors`}>
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Canvas</h2>
        <div className="flex items-center gap-2">
          <button className="text-sm rounded-md px-3 py-1.5 bg-black/5 dark:bg-white/10" type="button" onClick={onClear}>Clear</button>
        </div>
      </div>
      <div ref={listRef} className="flex flex-wrap gap-2 items-center">
        {blocks.length === 0 ? (
          <p className="text-sm opacity-60">Drop items here…</p>
        ) : (
          blocks.map((b, i) => (
            <>
              {hover && hover.index === i && hover.edge === "left" ? (
                <span key={`ins-left-${b.id}`} className="w-1 h-6 bg-blue-500 rounded-full animate-pulse" />
              ) : null}
              <BlockChip key={b.id} block={b} onRemove={(id) => setBlocks((prev) => prev.filter((x) => x.id !== id))} />
              {hover && hover.index === i && hover.edge === "right" ? (
                <span key={`ins-right-${b.id}`} className="w-1 h-6 bg-blue-500 rounded-full animate-pulse" />
              ) : null}
            </>
          ))
        )}
      </div>
      <div className="text-xs opacity-70 font-mono">{preview.source}</div>
    </section>
  );
}


