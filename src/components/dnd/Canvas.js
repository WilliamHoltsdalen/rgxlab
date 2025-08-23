"use client";

import { useMemo, useRef, useState, useEffect, Fragment } from "react";
import { useDroppable, useDndMonitor } from "@dnd-kit/core";
import { useSortable, SortableContext, horizontalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Blocks as B, Q } from "@/lib/regex/blocks";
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

function LeafChip({ block, containerId, setBlocks, isActive, onToggle, onMove, onRemove, canToggle, setQuantTarget, canHaveQuantifier, onHoverBlock, activeChipId }) {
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
      case "charset": return "#FFF8E1";
      case "choice": return "#F1F8E9";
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
  const charsetWidth = useMemo(() => {
    const inside = Array.isArray(block.sets) ? block.sets.join("") : "";
    const len = inside.length;
    const approx = (len * 8) + 14;
    const clamped = Math.max(40, Math.min(120, approx));
    return clamped;
  }, [block.sets]);
  const minWidthClass = isActive ? " min-w-[112px]" : "";
  function quantToString(q) {
    if (!q) return "";
    if (q.min === 0 && q.max === null) return q.lazy ? "*?" : "*";
    if (q.min === 1 && q.max === null) return q.lazy ? "+?" : "+";
    if (q.min === 0 && q.max === 1) return q.lazy ? "??" : "?";
    if (q.min === q.max) return `{${q.min}}${q.lazy ? "?" : ""}`;
    if (q.max == null) return `{${q.min},}${q.lazy ? "?" : ""}`;
    return `{${q.min},${q.max}}${q.lazy ? "?" : ""}`;
  }
  function updateQuant(nextQuant) {
    if (typeof setBlocks !== "function") return;
    setBlocks((prev) => {
      function mapList(list) {
        return (list || []).map((b) => {
          if (b.id === block.id) {
            return { ...b, quant: nextQuant };
          }
          if (b.kind === "group") {
            return { ...b, children: mapList(b.children || []) };
          }
          if (b.kind === "choice") {
            return { ...b, options: (b.options || []).map((opt) => mapList(opt || [])) };
          }
          return b;
        });
      }
      return mapList(prev);
    });
  }
  function makeLazyToggle() {
    const q = block.quant;
    if (!q) return;
    updateQuant({ ...q, lazy: !q.lazy });
  }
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
      onMouseEnter={() => { if (typeof onHoverBlock === "function") onHoverBlock(block.id); }}
      onMouseLeave={() => { if (typeof onHoverBlock === "function") onHoverBlock(null); }}
      onClick={(e) => { e.stopPropagation(); if (!canToggle) return; if (typeof onToggle === "function") onToggle(block.id); }}
      onKeyDown={(e) => { if (!canToggle) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (typeof onToggle === "function") onToggle(block.id); } }}
    >
      {canHaveQuantifier(block.kind) && (
        <button
          type="button"
          className={`absolute top-1 right-1 text-[10px] px-1 rounded border border-black/10 dark:border-white/10 ${
            block.quant 
              ? "bg-white/70 dark:bg-black/30" 
              : "bg-white/50 dark:bg-black/20 opacity-50"
          }`}
          onClick={(e) => { e.stopPropagation(); setQuantTarget({ id: block.id, kind: block.kind, quant: block.quant || null }); }}
          title={block.quant ? "Edit quantifier" : "Add quantifier"}
        >
          {block.quant ? quantToString(block.quant) : "+"}
        </button>
      )}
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
                if (b.kind === "choice") {
                  return { ...b, options: (b.options || []).map((opt) => updateValue(opt || [])) };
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
      ) : block.kind === "charset" ? (
        <>
          <div className="opacity-70 text-[10px] leading-none mb-1">charset</div>
          <div className="inline-flex items-center gap-1 align-middle">
            <span className="text-xs opacity-70">[</span>
            <input
              aria-label="charset content"
              className="inline-block align-middle rounded-sm border border-black/20 dark:border-white/20 bg-white text-slate-900 px-1 py-0.5 text-xs"
              value={Array.isArray(block.sets) ? block.sets.join("") : ""}
              placeholder="A-Za-z0-9_"
              onPointerDown={(e) => { e.stopPropagation(); }}
              onMouseDown={(e) => { e.stopPropagation(); }}
              onClick={(e) => { e.stopPropagation(); }}
              style={{ width: `${charsetWidth}px`, minWidth: "40px", maxWidth: "100px" }}
              onChange={(e) => {
              const nextVal = e.target.value;
              function updateSets(list) {
                return (list || []).map((b) => {
                  if (b.id === block.id && b.kind === "charset") {
                    return { ...b, sets: [nextVal] };
                  }
                  if (b.kind === "group") {
                    return { ...b, children: updateSets(b.children || []) };
                  }
                  if (b.kind === "choice") {
                    return { ...b, options: (b.options || []).map((opt) => updateSets(opt || [])) };
                  }
                  return b;
                });
              }
              if (typeof setBlocks === "function") {
                setBlocks((prev) => updateSets(prev));
              }
              }}
            />
            <span className="text-xs opacity-70">]</span>
          </div>
        </>
      ) : block.kind === "choice" ? (
        <>
          <div className="opacity-70 text-[10px] leading-none mb-1">choice</div>
          <div className="inline-flex items-center gap-1 align-middle">
            <span className="text-xs opacity-70">(?:</span>
            <div className="flex flex-wrap gap-1">
              {Array.isArray(block.options) && block.options.length > 0 ? (
                block.options.map((option, optionIndex) => {
                  const optionContainerId = `choice:${block.id}:${optionIndex}`;

                  const optionBlocks = Array.isArray(option) ? option.filter(Boolean) : [];
                  const optionLiteral = optionBlocks.length === 1 && optionBlocks[0].kind === "literal" ? optionBlocks[0].value : null;

                  return (
                    <div key={optionIndex} className="inline-flex items-center gap-1">
                      <ChoiceOptionContainer
                        droppableId={`choice-container:${block.id}:${optionIndex}`}
                        containerId={optionContainerId}
                        blocks={optionBlocks}
                        setBlocks={setBlocks}
                        onToggle={onToggle}
                        onMove={onMove}
                        onRemove={onRemove}
                        canToggle={canToggle}
                        setQuantTarget={setQuantTarget}
                        canHaveQuantifier={canHaveQuantifier}
                        onHoverBlock={onHoverBlock}
                        activeChipId={activeChipId}
                      />
                      {optionIndex < (block.options?.length || 0) - 1 && (
                        <span className="text-xs opacity-70">|</span>
                      )}
                    </div>
                  );
                })
              ) : (
                <input
                  aria-label="choice option 1"
                  className="inline-block align-middle rounded-sm border border-black/20 dark:border-white/20 bg-white text-slate-900 px-1 py-0.5 text-xs"
                  placeholder="option"
                  style={{ width: "60px", minWidth: "40px", maxWidth: "80px" }}
                  onPointerDown={(e) => { e.stopPropagation(); }}
                  onMouseDown={(e) => { e.stopPropagation(); }}
                  onClick={(e) => { e.stopPropagation(); }}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    if (typeof setBlocks === "function") {
                      setBlocks((prev) => {
                        function updateChoiceOptions(list) {
                          return (list || []).map((b) => {
                            if (b.id === block.id && b.kind === "choice") {
                              return { ...b, options: nextVal === "" ? [[]] : [[B.literal(nextVal)]] };
                            }
                            if (b.kind === "group") {
                              return { ...b, children: updateChoiceOptions(b.children || []) };
                            }
                            return b;
                          });
                        }
                        return updateChoiceOptions(prev);
                      });
                    }
                  }}
                />
              )}
            </div>
            <span className="text-xs opacity-70">)</span>
            <button
              type="button"
              aria-label="Choice settings"
              title="Settings"
              className="ml-1 rounded-sm bg-white/70 dark:bg-black/30 border border-black/10 dark:border-white/10 px-1 py-0.5 text-[10px] hover:bg-white/90 dark:hover:bg-black/50"
              onClick={(e) => {
                e.stopPropagation();
                if (typeof setQuantTarget === "function") {
                  setQuantTarget({ block, type: "choice-settings" });
                }
              }}
            >
              ⚙
            </button>
          </div>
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

function GroupChip({ block, parentContainerId, setBlocks, activeChipId, onToggle, onMove, onRemove, canToggle, setQuantTarget, canHaveQuantifier, onHoverBlock }) {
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
  function quantToString(q) {
    if (!q) return "";
    if (q.min === 0 && q.max === null) return q.lazy ? "*?" : "*";
    if (q.min === 1 && q.max === null) return q.lazy ? "+?" : "+";
    if (q.min === 0 && q.max === 1) return q.lazy ? "??" : "?";
    if (q.min === q.max) return `{${q.min}}${q.lazy ? "?" : ""}`;
    if (q.max == null) return `{${q.min},}${q.lazy ? "?" : ""}`;
    return `{${q.min},${q.max}}${q.lazy ? "?" : ""}`;
  }
  function updateQuant(nextQuant) {
    if (typeof setBlocks !== "function") return;
    setBlocks((prev) => {
      function mapList(list) {
        return (list || []).map((b) => {
          if (b.id === block.id) {
            return { ...b, quant: nextQuant };
          }
          if (b.kind === "group") {
            return { ...b, children: mapList(b.children || []) };
          }
          return b;
        });
      }
      return mapList(prev);
    });
  }
  function makeLazyToggle() {
    const q = block.quant;
    if (!q) return;
    updateQuant({ ...q, lazy: !q.lazy });
  }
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
      onMouseEnter={() => { if (typeof onHoverBlock === "function") onHoverBlock(block.id); }}
      onMouseLeave={() => { if (typeof onHoverBlock === "function") onHoverBlock(null); }}
      onClick={(e) => { e.stopPropagation(); if (!canToggle) return; if (typeof onToggle === "function") onToggle(block.id); }}
      onKeyDown={(e) => { if (!canToggle) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (typeof onToggle === "function") onToggle(block.id); } }}
    >
      <button
        type="button"
        className={`absolute top-1 right-1 text-[10px] px-1 rounded border border-black/10 dark:border-white/10 ${
          block.quant 
            ? "bg-white/70 dark:bg-black/30" 
            : "bg-white/50 dark:bg-black/20 opacity-50"
        }`}
        onClick={(e) => { e.stopPropagation(); setQuantTarget({ id: block.id, kind: block.kind, quant: block.quant || null }); }}
        title={block.quant ? "Edit quantifier" : "Add quantifier"}
      >
        {block.quant ? quantToString(block.quant) : "+"}
      </button>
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
                  <GroupChip block={child} parentContainerId={`group:${block.id}`} setBlocks={setBlocks} activeChipId={activeChipId} onToggle={onToggle} onMove={onMove} onRemove={onRemove} canToggle={canToggle} setQuantTarget={setQuantTarget} canHaveQuantifier={canHaveQuantifier} onHoverBlock={onHoverBlock} />
                ) : (
                  <LeafChip block={child} containerId={`group:${block.id}`} setBlocks={setBlocks} isActive={activeChipId === child.id} onToggle={onToggle} onMove={onMove} onRemove={onRemove} canToggle={canToggle} setQuantTarget={setQuantTarget} canHaveQuantifier={canHaveQuantifier} onHoverBlock={onHoverBlock} activeChipId={activeChipId} />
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

// Choice option container that can hold blocks (used when an option is not a simple literal)
function ChoiceOptionContainer({
  droppableId,
  containerId,
  blocks,
  setBlocks,
  onToggle,
  onMove,
  onRemove,
  canToggle,
  setQuantTarget,
  canHaveQuantifier,
  onHoverBlock,
  activeChipId,
}) {
  const { setNodeRef, isOver } = useDroppable({ id: droppableId });
  const items = Array.isArray(blocks) ? blocks : [];


  return (
    <SortableContext items={items.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
      <div
        ref={setNodeRef}
        className={`min-h-[28px] rounded-md px-1 py-0.5 border ${isOver ? "border-blue-400" : "border-black/10 dark:border-white/15"} bg-white/40 dark:bg-white/5 flex flex-wrap gap-1`}
      >
        {items.length === 0 ? (
          <span className="text-[11px] opacity-60">Drop blocks…</span>
        ) : (
          items.map((child) => (
            <span key={child.id} className="inline-flex">
              {child.kind === "group" ? (
                <GroupChip block={child} parentContainerId={containerId} setBlocks={setBlocks} activeChipId={activeChipId} onToggle={onToggle} onMove={onMove} onRemove={onRemove} canToggle={canToggle} setQuantTarget={setQuantTarget} canHaveQuantifier={canHaveQuantifier} onHoverBlock={onHoverBlock} />
              ) : (
                <LeafChip block={child} containerId={containerId} setBlocks={setBlocks} isActive={activeChipId === child.id} onToggle={onToggle} onMove={onMove} onRemove={onRemove} canToggle={canToggle} setQuantTarget={setQuantTarget} canHaveQuantifier={canHaveQuantifier} onHoverBlock={onHoverBlock} activeChipId={activeChipId} />
              )}
            </span>
          ))
        )}
      </div>
    </SortableContext>
  );
}

export default function Canvas({ blocks, hoverTarget, dragRect, setBlocks, onAddBlocks, onClear, canToggleOverlay = false, onHoverBlock }) {
  const listRef = useRef(null);
  const [isOverContainer, setIsOverContainer] = useState(false);
  const [isDraggingChip, setIsDraggingChip] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [activeChipId, setActiveChipId] = useState(null);
  const autoDismissTimerRef = useRef(null);
  const [quantTarget, setQuantTarget] = useState(null); // { id, kind, quant }
  
  // Helper: determine if a block can have quantifiers
  function canHaveQuantifier(kind) {
    return ["literal", "digit", "word", "whitespace", "any", "boundary", "group", "charset", "choice"].includes(kind);
  }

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
    // group container
    if (containerId.startsWith("group:")) {
      const targetId = containerId.slice("group:".length);
      function walk(list) {
        for (const b of list) {
          if (b.kind === "group" && b.id === targetId) return b.children || [];
          if (b.kind === "group") {
            const found = walk(b.children || []);
            if (found) return found;
          }
          if (b.kind === "choice") {
            for (const opt of b.options || []) {
              const found = walk(opt || []);
              if (found) return found;
            }
          }
        }
        return null;
      }
      return walk(tree) ?? [];
    }
    // choice container: choice:<id>:<index>
    if (containerId.startsWith("choice:")) {
      const [, choiceId, idxStr] = containerId.split(":");
      const optIndex = Number(idxStr);
      function walk(list) {
        for (const b of list || []) {
          if (b.kind === "choice" && b.id === choiceId) {
            return (b.options?.[optIndex]) || [];
          }
          if (b.kind === "group") {
            const res = walk(b.children || []);
            if (res) return res;
          }
          if (b.kind === "choice") {
            for (const opt of b.options || []) {
              const res = walk(opt || []);
              if (res) return res;
            }
          }
        }
        return null;
      }
      return walk(tree) ?? [];
    }
    return tree;
  }

  function setChildren(tree, containerId, children) {
    if (!containerId || containerId === "root") return children;
    if (containerId.startsWith("group:")) {
      const targetId = containerId.slice("group:".length);
      function mapList(list) {
        return (list || []).map((b) => {
          if (b.kind === "group" && b.id === targetId) {
            return { ...b, children };
          }
          if (b.kind === "group") {
            return { ...b, children: mapList(b.children || []) };
          }
          if (b.kind === "choice") {
            return { ...b, options: (b.options || []).map((opt) => mapList(opt || [])) };
          }
          return b;
        });
      }
      return mapList(tree);
    }
    if (containerId.startsWith("choice:")) {
      const [, choiceId, idxStr] = containerId.split(":");
      const optIndex = Number(idxStr);
      function mapList(list) {
        return (list || []).map((b) => {
          if (b.kind === "choice" && b.id === choiceId) {
            const opts = (b.options || []).slice();
            opts[optIndex] = children;
            return { ...b, options: opts };
          }
          if (b.kind === "group") {
            return { ...b, children: mapList(b.children || []) };
          }
          if (b.kind === "choice") {
            return { ...b, options: (b.options || []).map((opt) => mapList(opt || [])) };
          }
          return b;
        });
      }
      return mapList(tree);
    }
    return tree;
  }

  // Find a group's parent container id and the group's index within it
  function findGroupInfo(tree, groupId) {
    function walk(list, parentContainerId) {
      for (let i = 0; i < (list || []).length; i++) {
        const b = list[i];
        if (b && b.kind === "group" && b.id === groupId) {
          return { parentContainerId, indexInParent: i, containerId: groupId };
        }
        if (b && b.kind === "group") {
          const res = walk(b.children || [], `group:${b.id}`);
          if (res) return res;
        }
        if (b && b.kind === "choice") {
          for (let j = 0; j < (b.options || []).length; j++) {
            const res = walk(b.options[j] || [], `choice:${b.id}:${j}`);
            if (res) return res;
          }
        }
      }
      return null;
    }
    return walk(tree, "root");
  }

  // Find a choice's parent container id and the choice's index within it
  function findChoiceInfo(tree, choiceId) {
    function walk(list, parentContainerId) {
      for (let i = 0; i < (list || []).length; i++) {
        const b = list[i];
        if (b && b.kind === "choice" && b.id === choiceId) {
          return { parentContainerId, indexInParent: i, containerId: choiceId };
        }
        if (b && b.kind === "group") {
          const res = walk(b.children || [], `group:${b.id}`);
          if (res) return res;
        }
        if (b && b.kind === "choice") {
          for (let j = 0; j < (b.options || []).length; j++) {
            const res = walk(b.options[j] || [], `choice:${b.id}:${j}`);
            if (res) return res;
          }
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

      // 1) Enter neighboring group or choice if it exists on that side
      if (neighbor && (neighbor.kind === "group" || neighbor.kind === "choice")) {
        const movedBlock = current[idx];
        const without = current.slice();
        without.splice(idx, 1);
        let nextTree = setChildren(prev, containerId, without);
        
        if (neighbor.kind === "group") {
          const targetContainerId = `group:${neighbor.id}`;
          const targetChildren = getChildren(nextTree, targetContainerId) || [];
          const insertAtStart = dir > 0;
          const nextTarget = insertAtStart ? [movedBlock, ...targetChildren] : [...targetChildren, movedBlock];
          nextTree = setChildren(nextTree, targetContainerId, nextTarget);
        } else if (neighbor.kind === "choice") {
          // For choice blocks, find the first option and insert there
          const targetContainerId = `choice:${neighbor.id}:0`;
          const targetChildren = getChildren(nextTree, targetContainerId) || [];
          const insertAtStart = dir > 0;
          const nextTarget = insertAtStart ? [movedBlock, ...targetChildren] : [...targetChildren, movedBlock];
          nextTree = setChildren(nextTree, targetContainerId, nextTarget);
        }
        
        return nextTree;
      }

      // 2) If inside a group or choice and moving past its edge, exit the container
      if (typeof containerId === "string" && (containerId.startsWith("group:") || containerId.startsWith("choice:"))) {
        const childrenLen = current.length;
        const atLeftEdge = idx === 0 && dir < 0;
        const atRightEdge = idx === childrenLen - 1 && dir > 0;
        if (atLeftEdge || atRightEdge) {
          let containerInfo;
          if (containerId.startsWith("group:")) {
            const groupId = containerId.slice("group:".length);
            containerInfo = findGroupInfo(prev, groupId);
          } else if (containerId.startsWith("choice:")) {
            const [, choiceId, optionIndex] = containerId.split(":");
            containerInfo = findChoiceInfo(prev, choiceId);
          }
          
          if (containerInfo) {
            const movedBlock = current[idx];
            const without = current.slice();
            without.splice(idx, 1);
            let nextTree = setChildren(prev, containerId, without);
            const parentChildren = getChildren(nextTree, containerInfo.parentContainerId) || [];
            const containerIndex = parentChildren.findIndex((x) => x.id === containerInfo.containerId);
            const insertIndex = atLeftEdge ? Math.max(0, containerIndex) : Math.min(parentChildren.length, containerIndex + 1);
            const nextParent = parentChildren.slice();
            nextParent.splice(insertIndex, 0, movedBlock);
            nextTree = setChildren(nextTree, containerInfo.parentContainerId, nextParent);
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
                  <GroupChip block={b} parentContainerId="root" setBlocks={setBlocks} activeChipId={activeChipId} onToggle={(id) => setActiveChipId((prev) => prev === id ? null : id)} onMove={onMoveChip} onRemove={onRemoveChip} canToggle={canToggleOverlay} setQuantTarget={setQuantTarget} canHaveQuantifier={canHaveQuantifier} onHoverBlock={onHoverBlock} />
                ) : (
                  <LeafChip block={b} containerId="root" setBlocks={setBlocks} isActive={activeChipId === b.id} onToggle={(id) => setActiveChipId((prev) => prev === id ? null : id)} onMove={onMoveChip} onRemove={onRemoveChip} canToggle={canToggleOverlay} setQuantTarget={setQuantTarget} canHaveQuantifier={canHaveQuantifier} onHoverBlock={onHoverBlock} activeChipId={activeChipId} />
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

      {/* Quantifier editor modal (always available) */}
      <AnimatePresence>
        {quantTarget ? (
          <>
            <motion.div
              key="q-backdrop"
              className="fixed inset-0 z-40 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <motion.div
                key="q-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="quant-dialog-title"
                className="relative z-10 w-full max-w-sm rounded-lg border border-border bg-card p-4 shadow-lg"
                initial={{ y: 8, opacity: 0, scale: 0.98 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 8, opacity: 0, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <h3 id="quant-dialog-title" className="text-base font-medium">
                  {quantTarget.type === "choice-settings" ? "Choice Settings" : "Edit quantifier"}
                </h3>
                
                {quantTarget.type === "choice-settings" ? (
                  <ChoiceSettingsForm
                    block={quantTarget.block}
                    onApply={(updatedBlock) => {
                      setBlocks((prev) => {
                        function updateChoiceBlock(list) {
                          return (list || []).map((b) => {
                            if (b.id === quantTarget.block.id) return updatedBlock;
                            if (b.kind === "group") return { ...b, children: updateChoiceBlock(b.children || []) };
                            return b;
                          });
                        }
                        return updateChoiceBlock(prev);
                      });
                      setQuantTarget(null);
                    }}
                    onCancel={() => setQuantTarget(null)}
                  />
                ) : (
                  <QuantForm
                    initial={quantTarget.quant}
                    onApply={(q) => {
                      // update by id
                      setBlocks((prev) => {
                        function mapList(list) {
                          return (list || []).map((b) => {
                            if (b.id === quantTarget.id) return { ...b, quant: q };
                            if (b.kind === "group") return { ...b, children: mapList(b.children || []) };
                            if (b.kind === "choice") return { ...b, options: (b.options || []).map((opt) => mapList(opt || [])) };
                            return b;
                          });
                        }
                        return mapList(prev);
                      });
                      setQuantTarget(null);
                    }}
                    onCancel={() => setQuantTarget(null)}
                  />
                )}
              </motion.div>
            </div>
          </>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

function QuantForm({ initial, onApply, onCancel }) {
  const [min, setMin] = useState(initial?.min ?? 1);
  const [max, setMax] = useState(initial?.max ?? null);
  const [lazy, setLazy] = useState(Boolean(initial?.lazy));
  return (
    <form
      className="mt-2 flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        let q = null;
        if (min === 0 && max === null) q = Q.zeroOrMore();
        else if (min === 1 && max === null) q = Q.oneOrMore();
        else if (min === 0 && max === 1) q = Q.optional();
        else if (max == null) q = Q.atLeast(Number(min) || 0);
        else if (min === max) q = Q.exactly(Number(min) || 0);
        else q = Q.between(Number(min) || 0, Number(max) || 0);
        if (lazy) q = Q.lazify(q);
        if (typeof onApply === "function") onApply(q);
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="opacity-70">Min</span>
          <input type="number" className="rounded-md border border-border px-2 py-1 text-sm bg-background" value={min ?? ""} onChange={(e) => setMin(e.target.value === "" ? 0 : Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="opacity-70">Max (blank = ∞)</span>
          <input type="number" className="rounded-md border border-border px-2 py-1 text-sm bg-background" value={max ?? ""} onChange={(e) => setMax(e.target.value === "" ? null : Number(e.target.value))} />
        </label>
      </div>
      <label className="inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={lazy} onChange={(e) => setLazy(e.target.checked)} />
        <span>Lazy</span>
      </label>
      <div className="flex items-center justify-end gap-2">
        {initial && (
          <button 
            type="button" 
            className="rounded-md px-3 py-1.5 text-sm border border-red-200 text-red-700 hover:bg-red-50 dark:border-red-700 dark:hover:bg-red-900/20" 
            onClick={() => { if (typeof onApply === "function") onApply(null); }}
          >
            Remove
          </button>
        )}
        <button type="button" className="rounded-md px-3 py-1.5 text-sm border border-border" onClick={() => { if (typeof onCancel === "function") onCancel(); }}>Cancel</button>
        <button type="submit" className="rounded-md px-3 py-1.5 text-sm bg-foreground text-background">Apply</button>
      </div>
    </form>
  );
}

function ChoiceSettingsForm({ block, onApply, onCancel }) {
  const [options, setOptions] = useState(() => {
    if (Array.isArray(block.options) && block.options.length > 0) {
      return block.options.map(option => {
        if (Array.isArray(option) && option.length > 0) {
          if (option[0].kind === "literal") {
            return { value: option[0].value, blocks: option };
          } else {
            return { value: "", blocks: option };
          }
        }
        return { value: "", blocks: [] };
      });
    }
    return [{ value: "", blocks: [] }];
  });

  const addOption = () => {
    setOptions([...options, { value: "", blocks: [] }]);
  };

  const removeOption = (index) => {
    if (options.length > 1) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    const option = newOptions[index];
    
    if (option.blocks.length === 0) {
      // Empty option - update the value
      newOptions[index] = { ...option, value };
    } else if (option.blocks.length === 1 && option.blocks[0].kind === "literal") {
      // Single literal block - update the block value
      const updatedBlocks = [{ ...option.blocks[0], value }];
      newOptions[index] = { ...option, blocks: updatedBlocks };
    }
    
    setOptions(newOptions);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validOptions = options.filter(opt => {
      // Keep all options - empty ones can be filled later
      return true;
    });
    
    if (validOptions.length === 0) {
      validOptions.push({ type: "literal", value: "", blocks: [] });
    }
    
    const updatedBlock = {
      ...block,
      options: validOptions.map(opt => {
        if (opt.blocks.length === 0) {
          // Empty option - create literal if there's text, otherwise empty array
          return opt.value.trim() !== "" ? [B.literal(opt.value)] : [];
        } else {
          // Has blocks - return them as-is
          return opt.blocks;
        }
      })
    };
    
    onApply(updatedBlock);
  };

  return (
    <form className="mt-2 flex flex-col gap-3" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label className="block text-sm opacity-70">Number of options</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => removeOption(options.length - 1)}
            disabled={options.length <= 1}
            className="rounded-md px-2 py-1 text-sm border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            -
          </button>
          <span className="text-sm">{options.length}</span>
          <button
            type="button"
            onClick={addOption}
            className="rounded-md px-2 py-1 text-sm border border-border hover:bg-muted"
          >
            +
          </button>
        </div>
      </div>
      
      <div className="space-y-2">
        <label className="block text-sm opacity-70">Options</label>
        {options.map((option, index) => (
          <div key={index} className="flex items-center gap-2">
            <div className="flex-1">
              {option.blocks.length === 0 ? (
                <input
                  type="text"
                  value={option.value}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="w-full rounded-md border border-border px-2 py-1 text-sm bg-background"
                />
              ) : option.blocks.length === 1 && option.blocks[0].kind === "literal" ? (
                <input
                  type="text"
                  value={option.blocks[0].value}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="w-full rounded-md border border-border px-2 py-1 text-sm bg-background"
                />
              ) : (
                <div className="text-xs text-muted-foreground py-2">
                  Contains {option.blocks.length} block{option.blocks.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
            {options.length > 1 && (
              <button
                type="button"
                onClick={() => removeOption(index)}
                className="rounded-md px-2 py-1 text-sm border border-border hover:bg-muted text-red-600"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2">
        <button 
          type="button" 
          className="rounded-md px-3 py-1.5 text-sm border border-border" 
          onClick={onCancel}
        >
          Cancel
        </button>
        <button 
          type="submit" 
          className="rounded-md px-3 py-1.5 text-sm bg-foreground text-background"
        >
          Apply
        </button>
      </div>
    </form>
  );
}


