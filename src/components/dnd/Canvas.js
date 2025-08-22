"use client";

import { useMemo, useRef, useState, Fragment } from "react";
import { useDroppable, useDndMonitor } from "@dnd-kit/core";
import { useSortable, SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Blocks as B } from "@/lib/regex/blocks";

// Flash utility replacement using CSS animation
function flash(el) {
  if (!el) return;
  el.classList.remove("flash-once");
  // force reflow
  // eslint-disable-next-line no-unused-expressions
  el.offsetWidth;
  el.classList.add("flash-once");
}

function BlockChip({ block, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id, data: { type: "canvas-item" } });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : "auto",
  };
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
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="canvas-chip relative group rounded-md px-3 py-2 pr-7 text-sm border border-black/10 dark:border-white/10 text-slate-800 shadow-sm hover:shadow transition-transform duration-150 will-change-transform select-none"
      style={{ backgroundColor: color, ...style }}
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
  const listRef = useRef(null);
  const [isOverContainer, setIsOverContainer] = useState(false);
  const [isDraggingChip, setIsDraggingChip] = useState(false);

  useDndMonitor({
    onDragStart({ active }) {
      const activeType = active.data?.current?.type;
      setIsDraggingChip(activeType === "canvas-item");
    },
    onDragMove({ over, active }) {
      const activeType = active.data?.current?.type;
      const overContainer = over?.id === "canvas-container";
      setIsOverContainer(overContainer && activeType === "palette-item");
    },
    onDragEnd() {
      setIsOverContainer(false);
      setIsDraggingChip(false);
    },
    onDragCancel() {
      setIsOverContainer(false);
      setIsDraggingChip(false);
    },
  });

  const { setNodeRef: setContainerRef, isOver } = useDroppable({ id: "canvas-container" });
  const { setNodeRef: setTrashRef, isOver: isOverTrash } = useDroppable({ id: "trash" });
  const trashPattern = isOverTrash
    ? 'repeating-linear-gradient(45deg, rgba(239,68,68,0.16) 0, rgba(239,68,68,0.16) 8px, rgba(239,68,68,0.28) 8px, rgba(239,68,68,0.28) 16px)'
    : 'repeating-linear-gradient(45deg, rgba(239,68,68,0.10) 0, rgba(239,68,68,0.10) 8px, rgba(239,68,68,0.18) 8px, rgba(239,68,68,0.18) 16px)';

  return (
    <section ref={setContainerRef} className={`min-h-[220px] rounded-lg border border-dashed ${(isOverContainer || isOver) ? "border-blue-400" : "border-black/15 dark:border-white/20"} bg-white/40 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-3 transition-colors`}>
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Canvas</h2>
        <div className="flex items-center gap-2">
          <button className="text-sm rounded-md px-3 py-1.5 bg-black/5 dark:bg-white/10" type="button" onClick={onClear}>Clear</button>
        </div>
      </div>
      <SortableContext items={blocks.map((b) => b.id)} strategy={horizontalListSortingStrategy}>
        <div ref={listRef} className="flex flex-wrap gap-2 items-center">
          {blocks.length === 0 ? (
            <p className="text-sm opacity-60">Drop items here…</p>
          ) : (
            blocks.map((b) => (
              <Fragment key={b.id}>
                <BlockChip block={b} onRemove={(id) => setBlocks((prev) => prev.filter((x) => x.id !== id))} />
              </Fragment>
            ))
          )}
        </div>
      </SortableContext>
      {isDraggingChip ? (
        <div
          ref={setTrashRef}
          className={`mt-3 ml-auto w-56 rounded-md border text-sm px-3 py-2 flex items-center justify-center transition-colors ${isOverTrash ? "bg-red-500/15 border-red-500 text-white" : "bg-red-500/10 border-red-300 text-white"}`}
          style={{ backgroundImage: trashPattern }}
        >
          Drop here to remove
        </div>
      ) : null}
    </section>
  );
}


