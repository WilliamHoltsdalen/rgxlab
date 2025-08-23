"use client";

import { useMemo, useRef, useState, useEffect, Fragment } from "react";
import { useDroppable, useDndMonitor } from "@dnd-kit/core";
import { useSortable, SortableContext, horizontalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Blocks as B } from "@/lib/regex/blocks";
import { Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

// Flash utility replacement using CSS animation
function flash(el) {
  if (!el) return;
  el.classList.remove("flash-once");
  // force reflow
  // eslint-disable-next-line no-unused-expressions
  el.offsetWidth;
  el.classList.add("flash-once");
}

function LeafChip({ block, containerId, setBlocks, isActive, onToggle, onMove, onRemove, canToggle }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id, data: { type: "canvas-item", containerId } });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : "auto",
    cursor: isDragging ? "grabbing" : "grab",
  };
  const color = useMemo(() => {
    switch (block.kind) {
      case "literal": return "#E3F2FD";
      case "digit": return "#E8F5E9";
      case "word": return "#FFF3E0";
      case "whitespace": return "#F3E5F5";
      case "any": return "#FCE4EC";
      case "group": return "#E0F7FA";
      case "start": return "#E3F2FD";
      case "end": return "#E8F5E9";
      default: return "#ECEFF1";
    }
  }, [block.kind]);
  const inputWidth = useMemo(() => {
    const len = (block.value || "").length;
    const approx = (len * 8) + 14; // ~8px per char + padding
    const clamped = Math.max(40, Math.min(80, approx));
    return clamped;
  }, [block.value]);
  const minWidthClass = isActive ? " min-w-[112px]" : "";
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`canvas-chip relative group rounded-md px-3 py-2 pr-7 text-sm border border-black/10 dark:border-white/10 text-slate-800 shadow-sm hover:shadow transition-transform duration-150 will-change-transform select-none${minWidthClass}`}
      style={{ backgroundColor: color, ...style }}
      data-id={block.id}
      data-container-id={containerId}
      role="button"
      tabIndex={0}
      onClick={(e) => { e.stopPropagation(); if (!canToggle) return; if (typeof onToggle === "function") onToggle(block.id); }}
      onKeyDown={(e) => { if (!canToggle) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (typeof onToggle === "function") onToggle(block.id); } }}
    >
      {block.kind === "literal" ? (
        <>
          <div className="opacity-70 text-[10px] leading-none mb-1">literal</div>
          <input
            aria-label="literal value"
            className="inline-block align-middle rounded-sm border border-black/20 dark:border-white/20 bg-white text-slate-900 px-1 py-0.5 text-xs"
            value={block.value || ""}
            placeholder="text"
            onPointerDown={(e) => { e.stopPropagation(); }}
            onMouseDown={(e) => { e.stopPropagation(); }}
            onClick={(e) => { e.stopPropagation(); }}
            style={{ width: `${inputWidth}px`, minWidth: "40px", maxWidth: "80px" }}
            onChange={(e) => {
            const nextVal = e.target.value;
            // Update this literal block's value immutably in the tree
            function updateValue(list) {
              return (list || []).map((b) => {
                if (b.id === block.id && b.kind === "literal") {
                  return { ...b, value: nextVal };
                }
                if (b.kind === "group") {
                  return { ...b, children: updateValue(b.children || []) };
                }
                return b;
              });
            }
            if (typeof setBlocks === "function") {
              setBlocks((prev) => updateValue(prev));
            }
            }}
          />
        </>
      ) : (
        block.kind
      )}
      {isActive ? (
        <>
          <div className="pointer-events-none absolute inset-0 rounded-md bg-slate-200/60 dark:bg-slate-900/40 backdrop-blur-sm z-10" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-between gap-1 px-1 z-20">
          <span className="pointer-events-auto">
            <button
              type="button"
              aria-label="Move left"
              title="Move left"
              className="rounded-sm bg-background border border-border p-1 shadow"
              onClick={(e) => { e.stopPropagation(); if (typeof onMove === "function") onMove(block.id, containerId, -1); }}
            >
              <ChevronLeft size={14} className="text-foreground" aria-hidden="true" />
            </button>
          </span>
          <span className="pointer-events-auto">
            <button
              type="button"
              aria-label="Remove"
              title="Remove"
              className="rounded-sm bg-background border border-border p-1 shadow"
              onClick={(e) => { e.stopPropagation(); if (typeof onRemove === "function") onRemove(block.id, containerId); }}
            >
              <Trash2 size={14} className="text-foreground" aria-hidden="true" />
            </button>
          </span>
          <span className="pointer-events-auto">
            <button
              type="button"
              aria-label="Move right"
              title="Move right"
              className="rounded-sm bg-background border border-border p-1 shadow"
              onClick={(e) => { e.stopPropagation(); if (typeof onMove === "function") onMove(block.id, containerId, 1); }}
            >
              <ChevronRight size={14} className="text-foreground" aria-hidden="true" />
            </button>
          </span>
          </div>
        </>
      ) : null}
    </div>
  );
}

function GroupChip({ block, parentContainerId, setBlocks, activeChipId, onToggle, onMove, onRemove, canToggle }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id, data: { type: "canvas-item", containerId: parentContainerId } });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : "auto",
    cursor: isDragging ? "grabbing" : "grab",
  };
  const color = "#E0F7FA";
  const innerContainerId = `group-container:${block.id}`;
  const { setNodeRef: setInnerRef, isOver: isOverInner } = useDroppable({ id: innerContainerId });
  const children = Array.isArray(block.children) ? block.children : [];
  const isActive = activeChipId === block.id;
  const minWidthClass = isActive ? " min-w-[112px]" : "";
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`relative rounded-md px-3 py-2 text-sm border border-black/10 dark:border-white/10 text-slate-800 shadow-sm hover:shadow transition-transform duration-150 will-change-transform select-none${minWidthClass}`}
      style={{ backgroundColor: color, ...style }}
      data-id={block.id}
      data-container-id={parentContainerId}
      role="button"
      tabIndex={0}
      onClick={(e) => { e.stopPropagation(); if (!canToggle) return; if (typeof onToggle === "function") onToggle(block.id); }}
      onKeyDown={(e) => { if (!canToggle) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (typeof onToggle === "function") onToggle(block.id); } }}
    >
      <div className="opacity-70 text-xs mb-1">group</div>
      <SortableContext items={children.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
        <div
          ref={setInnerRef}
          className={`min-h-[36px] rounded-md px-2 py-1 border ${isOverInner ? "border-blue-400" : "border-black/10 dark:border-white/15"} bg-white/40 dark:bg-white/5 flex flex-wrap gap-2`}
        >
          {children.length === 0 ? (
            <span className="text-xs opacity-50">Drop into group…</span>
          ) : (
            children.map((child) => (
              <span key={child.id} className="inline-flex">
                {child.kind === "group" ? (
                  <GroupChip block={child} parentContainerId={`group:${block.id}`} setBlocks={setBlocks} activeChipId={activeChipId} onToggle={onToggle} onMove={onMove} onRemove={onRemove} canToggle={canToggle} />
                ) : (
                  <LeafChip block={child} containerId={`group:${block.id}`} setBlocks={setBlocks} isActive={activeChipId === child.id} onToggle={onToggle} onMove={onMove} onRemove={onRemove} canToggle={canToggle} />
                )}
              </span>
            ))
          )}
        </div>
      </SortableContext>
      {isActive ? (
        <>
          <div className="pointer-events-none absolute inset-0 rounded-md bg-slate-200/60 dark:bg-slate-900/40 backdrop-blur-sm z-10" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-between gap-1 px-1 z-20">
          <span className="pointer-events-auto">
            <button
              type="button"
              aria-label="Move left"
              title="Move left"
              className="rounded-sm bg-background border border-border p-1 shadow"
              onClick={(e) => { e.stopPropagation(); if (typeof onMove === "function") onMove(block.id, parentContainerId, -1); }}
            >
              <ChevronLeft size={14} className="text-foreground" aria-hidden="true" />
            </button>
          </span>
          <span className="pointer-events-auto">
            <button
              type="button"
              aria-label="Remove"
              title="Remove"
              className="rounded-sm bg-background border border-border p-1 shadow"
              onClick={(e) => { e.stopPropagation(); if (typeof onRemove === "function") onRemove(block.id, parentContainerId); }}
            >
              <Trash2 size={14} className="text-foreground" aria-hidden="true" />
            </button>
          </span>
          <span className="pointer-events-auto">
            <button
              type="button"
              aria-label="Move right"
              title="Move right"
              className="rounded-sm bg-background border border-border p-1 shadow"
              onClick={(e) => { e.stopPropagation(); if (typeof onMove === "function") onMove(block.id, parentContainerId, 1); }}
            >
              <ChevronRight size={14} className="text-foreground" aria-hidden="true" />
            </button>
          </span>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function Canvas({ blocks, hoverTarget, dragRect, setBlocks, onAddBlocks, onClear, canToggleOverlay = false }) {
  const listRef = useRef(null);
  const [isOverContainer, setIsOverContainer] = useState(false);
  const [isDraggingChip, setIsDraggingChip] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [activeChipId, setActiveChipId] = useState(null);
  const autoDismissTimerRef = useRef(null);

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

  // Helpers for local move/remove actions without dragging (used by mobile overlay)
  function getChildren(tree, containerId) {
    if (!containerId || containerId === "root") return tree;
    if (!containerId.startsWith("group:")) return tree;
    const targetId = containerId.slice("group:".length);
    function walk(list) {
      for (const b of list) {
        if (b.kind === "group" && b.id === targetId) return b.children || [];
        if (b.kind === "group") {
          const found = walk(b.children || []);
          if (found) return found;
        }
      }
      return null;
    }
    return walk(tree) ?? [];
  }

  function setChildren(tree, containerId, children) {
    if (!containerId || containerId === "root") return children;
    if (!containerId.startsWith("group:")) return tree;
    const targetId = containerId.slice("group:".length);
    function mapList(list) {
      return (list || []).map((b) => {
        if (b.kind === "group" && b.id === targetId) {
          return { ...b, children };
        }
        if (b.kind === "group") {
          return { ...b, children: mapList(b.children || []) };
        }
        return b;
      });
    }
    return mapList(tree);
  }

  // Find a group's parent container id and the group's index within it
  function findGroupInfo(tree, groupId) {
    function walk(list, parentContainerId) {
      for (let i = 0; i < (list || []).length; i++) {
        const b = list[i];
        if (b && b.kind === "group" && b.id === groupId) {
          return { parentContainerId, indexInParent: i };
        }
        if (b && b.kind === "group") {
          const res = walk(b.children || [], `group:${b.id}`);
          if (res) return res;
        }
      }
      return null;
    }
    return walk(tree, "root");
  }

  function onMoveChip(id, containerId, delta) {
    const dir = (delta || 0) < 0 ? -1 : 1;
    setBlocks((prev) => {
      const current = getChildren(prev, containerId);
      const idx = current.findIndex((x) => x.id === id);
      if (idx === -1) return prev;
      const neighborIndex = idx + dir;
      const neighbor = current[neighborIndex];

      // 1) Enter neighboring group if it exists on that side
      if (neighbor && neighbor.kind === "group") {
        const movedBlock = current[idx];
        const without = current.slice();
        without.splice(idx, 1);
        let nextTree = setChildren(prev, containerId, without);
        const targetContainerId = `group:${neighbor.id}`;
        const targetChildren = getChildren(nextTree, targetContainerId) || [];
        const insertAtStart = dir > 0;
        const nextTarget = insertAtStart ? [movedBlock, ...targetChildren] : [...targetChildren, movedBlock];
        nextTree = setChildren(nextTree, targetContainerId, nextTarget);
        return nextTree;
      }

      // 2) If inside a group and moving past the group's edge, exit the group
      if (typeof containerId === "string" && containerId.startsWith("group:")) {
        const childrenLen = current.length;
        const atLeftEdge = idx === 0 && dir < 0;
        const atRightEdge = idx === childrenLen - 1 && dir > 0;
        if (atLeftEdge || atRightEdge) {
          const groupId = containerId.slice("group:".length);
          const info = findGroupInfo(prev, groupId);
          if (info) {
            const movedBlock = current[idx];
            const without = current.slice();
            without.splice(idx, 1);
            let nextTree = setChildren(prev, containerId, without);
            const parentChildren = getChildren(nextTree, info.parentContainerId) || [];
            const groupIndex = parentChildren.findIndex((x) => x.id === groupId);
            const insertIndex = atLeftEdge ? Math.max(0, groupIndex) : Math.min(parentChildren.length, groupIndex + 1);
            const nextParent = parentChildren.slice();
            nextParent.splice(insertIndex, 0, movedBlock);
            nextTree = setChildren(nextTree, info.parentContainerId, nextParent);
            return nextTree;
          }
        }
      }

      // 3) Default: simple intra-container move
      const nextIndex = Math.max(0, Math.min(current.length - 1, idx + dir));
      if (nextIndex === idx) return prev;
      const moved = arrayMove(current, idx, nextIndex);
      return setChildren(prev, containerId, moved);
    });
  }

  function onRemoveChip(id, containerId) {
    setBlocks((prev) => {
      const current = getChildren(prev, containerId);
      const idx = current.findIndex((x) => x.id === id);
      if (idx === -1) return prev;
      const next = current.slice();
      next.splice(idx, 1);
      return setChildren(prev, containerId, next);
    });
    setActiveChipId((prev) => (prev === id ? null : prev));
  }

  // Auto-dismiss overlay after 2s of inactivity
  useEffect(() => {
    if (!activeChipId) {
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
        autoDismissTimerRef.current = null;
      }
      return;
    }
    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
    }
    autoDismissTimerRef.current = setTimeout(() => {
      setActiveChipId(null);
    }, 3000);
    return () => {
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
        autoDismissTimerRef.current = null;
      }
    };
  }, [activeChipId]);

  return (
    <section ref={setContainerRef} className={`min-h-[220px] rounded-lg border border-dashed ${(isOverContainer || isOver) ? "border-blue-400" : "border-border"} bg-white/40 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-3 transition-colors`}>
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Canvas</h2>
        <div className="flex items-center gap-2">
          <motion.button
            className="text-sm rounded-md px-3 py-1.5 bg-foreground text-background inline-flex items-center gap-2"
            type="button"
            onClick={() => { setShowConfirm(true); }}
            whileHover={{ scale: 1.06, y: -1 }}
            whileTap={{ scale: 0.96, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Trash2 size={16} aria-hidden="true" />
            <span aria-hidden>Clear</span>
            <span className="sr-only">Clear canvas</span>
          </motion.button>
        </div>
      </div>
      <SortableContext items={blocks.map((b) => b.id)} strategy={horizontalListSortingStrategy}>
        <div ref={listRef} className="flex flex-wrap gap-2 items-center" onClick={() => setActiveChipId(null)}>
          {blocks.length === 0 ? (
            <p className="text-sm opacity-60">Drop items here…</p>
          ) : (
            blocks.map((b) => (
              <span key={b.id} className="inline-flex">
                {b.kind === "group" ? (
                  <GroupChip block={b} parentContainerId="root" setBlocks={setBlocks} activeChipId={activeChipId} onToggle={(id) => setActiveChipId((prev) => prev === id ? null : id)} onMove={onMoveChip} onRemove={onRemoveChip} canToggle={canToggleOverlay} />
                ) : (
                  <LeafChip block={b} containerId="root" setBlocks={setBlocks} isActive={activeChipId === b.id} onToggle={(id) => setActiveChipId((prev) => prev === id ? null : id)} onMove={onMoveChip} onRemove={onRemoveChip} canToggle={canToggleOverlay} />
                )}
              </span>
            ))
          )}
        </div>
      </SortableContext>
      {isDraggingChip ? (
        <div className={`mt-3 ml-auto w-56 rounded-md border text-sm px-3 py-2 flex items-center justify-center relative transition-colors ${isOverTrash ? "bg-red-500/15 border-red-500 text-foreground" : "bg-red-500/10 border-red-300 text-foreground"}`} style={{ backgroundImage: trashPattern }}>
          Drop here to remove
          <div ref={setTrashRef} className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-6 rounded" aria-hidden />
        </div>
      ) : null}
      <AnimatePresence>
        {showConfirm ? (
          <>
            <motion.div
              key="backdrop"
              className="fixed inset-0 z-40 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <motion.div
                key="dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="clear-canvas-title"
                className="relative z-10 w-full max-w-sm rounded-lg border border-border bg-card p-4 shadow-lg"
                initial={{ y: 8, opacity: 0, scale: 0.98 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 8, opacity: 0, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <h3 id="clear-canvas-title" className="text-base font-medium">Clear canvas?</h3>
                <p className="mt-1 text-sm opacity-80">{blocks.length > 0 ? `${blocks.length} block${blocks.length === 1 ? "" : "s"} will be removed.` : "No blocks present."}</p>
                <div className="mt-4 flex items-center justify-end gap-2">
                  <motion.button type="button" className="rounded-md px-3 py-1.5 text-sm border border-border" onClick={() => setShowConfirm(false)} whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.96, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>Cancel</motion.button>
                  <motion.button
                    type="button"
                    className="rounded-md px-3 py-1.5 text-sm bg-red-600 text-white"
                    onClick={() => { onClear(); setShowConfirm(false); toast.success("Canvas cleared"); }}
                    whileHover={{ scale: 1.06, y: -1 }}
                    whileTap={{ scale: 0.96, y: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    Clear
                  </motion.button>
                </div>
              </motion.div>
            </div>
          </>
        ) : null}
      </AnimatePresence>
    </section>
  );
}


