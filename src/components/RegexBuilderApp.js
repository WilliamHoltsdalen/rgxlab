"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import Palette from "./dnd/Palette";
import Canvas from "./dnd/Canvas";
import LiveTester from "./tester/LiveTester";
import OutputControls from "./tester/OutputControls";
import Image from "next/image";
import FlagsMenu from "@/components/FlagsMenu";
import { Presets } from "@/lib/regex/presets";
import { buildRegex } from "@/lib/regex/builder";
import { parseRegexToBlocks } from "@/lib/regex/parser";
import { DndContext, useSensor, useSensors, PointerSensor, KeyboardSensor, DragOverlay, closestCenter } from "@dnd-kit/core";
import { snapCenterToCursor } from "@dnd-kit/modifiers";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";

const LANGUAGES = [
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "ruby", label: "Ruby" },
  { id: "php", label: "PHP" },
  { id: "go", label: "Go (RE2)" },
  { id: "dotnet", label: ".NET" },
];

export default function RegexBuilderApp() {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => { setIsClient(true); }, []);
  const [language, setLanguage] = useState("javascript");
  const [flags, setFlags] = useState({ i: true, m: false, s: false, u: true, g: false, y: false });
  const [blocks, setBlocks] = useState([]);
  const [sample, setSample] = useState("Try dragging blocks and test here. Email: test@example.com");
  const [activeDrag, setActiveDrag] = useState(null);
  const [dragRect, setDragRect] = useState(null); // { width, height }
  const [hoverTarget, setHoverTarget] = useState(null);
  const [hoveredBlockId, setHoveredBlockId] = useState(null);
  const [manualSource, setManualSource] = useState("");
  const lastOriginRef = useRef("builder"); // 'builder' | 'manual'

  const regex = useMemo(() => buildRegex(language, blocks, { flags }), [language, blocks, flags]);

  function parseManualSource(source) {
    const trimmed = String(source ?? "");
    if (trimmed.length === 0) return null;
    if (trimmed.startsWith("/")) {
      const lastSlash = trimmed.lastIndexOf("/");
      if (lastSlash > 0) {
        const body = trimmed.slice(1, lastSlash);
        const fl = trimmed.slice(lastSlash + 1).replace(/[^gimsuy]/g, "");
        return { body, flags: fl, source: trimmed };
      }
    }
    // Fallback: treat entire string as body with no flags
    return { body: trimmed, flags: "", source: `/${trimmed}/` };
  }

  const manualParsed = useMemo(() => parseManualSource(manualSource), [manualSource]);

  const manualInvalid = useMemo(() => {
    if (!manualParsed) return false;
    try {
      // Validate in JS environment (LiveTester also runs in JS)
      // Keep only supported JS flags to avoid runtime throws from unknown flags
      const jsFlags = (manualParsed.flags || "").replace(/[^gimsuy]/g, "");
      // eslint-disable-next-line no-new
      new RegExp(manualParsed.body || "", jsFlags);
      return false;
    } catch {
      return true;
    }
  }, [manualParsed]);

  const effectiveRegex = useMemo(() => {
    if (manualParsed && lastOriginRef.current === "manual") {
      return { body: manualParsed.body, flags: manualParsed.flags, source: manualParsed.source };
    }
    return regex;
  }, [manualParsed, regex]);

  // Sync builder -> manual input (when user edits canvas or flags)
  useEffect(() => {
    if (lastOriginRef.current === "builder") {
      setManualSource(regex.source);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regex.source]);

  // When manualSource changes due to user typing, parse and push into canvas
  useEffect(() => {
    if (lastOriginRef.current !== "manual") return;
    const trimmed = manualSource.trim();
    if (trimmed.length === 0) {
      setBlocks([]);
      return;
    }
    if (!manualParsed || manualInvalid) return; // don't sync invalid to canvas
    const newBlocks = parseRegexToBlocks(manualParsed.body || "");
    setBlocks(newBlocks);
    // we intentionally do not alter flags here; user can toggle flags separately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualParsed?.body, manualInvalid, manualSource]);

  const setManualSourceFromUser = useCallback((value) => {
    lastOriginRef.current = "manual";
    setManualSource(value);
  }, []);

  const markBuilderOrigin = useCallback(() => {
    lastOriginRef.current = "builder";
  }, []);

  const onAddBlocks = useCallback((newBlocks) => {
    // Ensure unique ids when adding from palette taps or other sources
    setBlocks((prev) => [...prev, ...rekeyBlocks(newBlocks)]);
  }, []);

  const onClear = useCallback(() => setBlocks([]), []);

  const onLoadPreset = useCallback((name) => {
    const factory = Presets[name];
    if (factory) {
      markBuilderOrigin();
      setBlocks(factory());
    }
  }, []);

  const onAppendPreset = useCallback((name) => {
    const factory = Presets[name];
    if (factory) {
      markBuilderOrigin();
      setBlocks((prev) => [...prev, ...factory()]);
    }
  }, []);

  // dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Collision detection that ignores the trash zone unless the pointer is very close to it
  function safeCollisionDetection(args) {
    const { droppableContainers, pointerCoordinates } = args;
    if (!pointerCoordinates) return closestCenter(args);
    const ITEM_Y_THRESHOLD = 36; // px vertical proximity required to target a specific item
    const filtered = droppableContainers.filter((c) => {
      const id = c?.id;
      const rect = c?.rect?.current || c?.rect;
      if (!rect) return false;
      // Keep container surfaces always available
      if (typeof id === "string" && (id === "canvas-container" || id.startsWith("group-container:") || id === "palette-area")) {
        return true;
      }
      // Apply trash proximity threshold
      if (id === "trash") {
        const withinY = pointerCoordinates.y >= (rect.top - 28);
        const withinX = pointerCoordinates.x >= (rect.left - 16) && pointerCoordinates.x <= (rect.right + 16);
        return withinY && withinX;
      }
      // For individual items, require pointer to be within vertical threshold of the item box
      const centerY = (rect.top + rect.bottom) / 2;
      const dy = Math.abs(pointerCoordinates.y - centerY);
      return dy <= ITEM_Y_THRESHOLD;
    });
    // If we filtered everything out (e.g., pointer far above items), fall back to original list
    const containers = filtered.length > 0 ? filtered : droppableContainers;
    return closestCenter({ ...args, droppableContainers: containers });
  }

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

  function rekeyBlocks(list) {
    return (list || []).map(rekeyDeep);
  }

  // ----- Nested containers helpers -----
  function getContainerChildren(tree, containerId) {
    if (!containerId || containerId === "root") return tree;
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

  function setContainerChildren(tree, containerId, children) {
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

  // ----- Safety helpers: prevent dropping a group inside itself or its descendants -----
  function findBlockById(list, id) {
    for (const b of list) {
      if (b.id === id) return b;
      if (b.kind === "group") {
        const found = findBlockById(b.children || [], id);
        if (found) return found;
      }
    }
    return null;
  }

  function groupContainsGroup(rootBlocks, ancestorGroupId, candidateGroupId) {
    const ancestor = findBlockById(rootBlocks, ancestorGroupId);
    if (!ancestor || ancestor.kind !== "group") return false;
    function walk(children) {
      for (const c of children || []) {
        if (c.kind === "group") {
          if (c.id === candidateGroupId) return true;
          if (walk(c.children || [])) return true;
        }
      }
      return false;
    }
    return walk(ancestor.children || []);
  }

  function removeFromContainer(tree, containerId, id) {
    const children = getContainerChildren(tree, containerId);
    const idx = children.findIndex((x) => x.id === id);
    if (idx === -1) return { nextTree: tree, removed: null, index: -1 };
    const removed = children[idx];
    const nextChildren = children.slice();
    nextChildren.splice(idx, 1);
    const nextTree = setContainerChildren(tree, containerId, nextChildren);
    return { nextTree, removed, index: idx };
  }

  function insertIntoContainer(tree, containerId, index, items) {
    const children = getContainerChildren(tree, containerId);
    const nextChildren = children.slice();
    const safeIndex = Math.max(0, Math.min(index, nextChildren.length));
    nextChildren.splice(safeIndex, 0, ...items);
    return setContainerChildren(tree, containerId, nextChildren);
  }

  function handleDragEnd(event) {
    const { active, over } = event;
    if (!active || !over) return;

    const activeData = active.data?.current;
    const overData = over.data?.current;

    // Dropped over palette: cancel insertion for palette items
    if (activeData?.type === "palette-item" && over.id === "palette-area") {
      return;
    }

    // Deleting by dropping into trash
    if (activeData?.type === "canvas-item" && over.id === "trash") {
      const sourceContainer = activeData.containerId || "root";
      setBlocks((prev) => removeFromContainer(prev, sourceContainer, active.id).nextTree);
      return;
    }

    // Determine target container and index
    let targetContainer = "root";
    let targetIndex = null;
    if (typeof over.id === "string" && over.id.startsWith("group-container:")) {
      targetContainer = `group:${over.id.slice("group-container:".length)}`;
      targetIndex = getContainerChildren(blocks, targetContainer).length; // append
    } else if (typeof over.id === "string" && over.id.startsWith("choice-container:")) {
      const [, choiceId, optionIndex] = over.id.split(":");
      targetContainer = `choice:${choiceId}:${optionIndex}`;
      targetIndex = getContainerChildren(blocks, targetContainer).length; // append
    } else if (overData?.containerId) {
      targetContainer = overData.containerId;
      const targetChildren = getContainerChildren(blocks, targetContainer);
      const idx = targetChildren.findIndex((x) => x.id === over.id);
      targetIndex = idx === -1 ? targetChildren.length : idx;
    } else if (over.id === "canvas-container") {
      targetContainer = "root";
      targetIndex = blocks.length;
    } else {
      // over is a root item id
      const idx = blocks.findIndex((b) => b.id === over.id);
      targetContainer = "root";
      targetIndex = idx === -1 ? blocks.length : idx;
    }

    // Reordering/moving existing canvas item
    if (activeData?.type === "canvas-item") {
      const sourceContainer = activeData.containerId || "root";
      // Guard: don't allow dropping a group into itself or one of its descendants
      if (typeof targetContainer === "string" && targetContainer.startsWith("group:")) {
        const targetGroupId = targetContainer.slice("group:".length);
        if (active.id === targetGroupId) {
          return; // cannot drop a group into itself
        }
        const activeBlock = findBlockById(blocks, active.id);
        if (activeBlock && activeBlock.kind === "group") {
          if (groupContainsGroup(blocks, activeBlock.id, targetGroupId)) {
            return; // cannot drop a group inside its own descendant
          }
        }
      }
      if (sourceContainer === targetContainer) {
        const list = getContainerChildren(blocks, sourceContainer);
        const oldIndex = list.findIndex((x) => x.id === active.id);
        const newIndex = targetIndex;
        if (oldIndex === -1 || newIndex == null || oldIndex === newIndex) return;
        setBlocks((prev) => {
          const current = getContainerChildren(prev, sourceContainer);
          const moved = arrayMove(current, oldIndex, newIndex);
          return setContainerChildren(prev, sourceContainer, moved);
        });
      } else {
        // Cross-container move
        setBlocks((prev) => {
          const removedRes = removeFromContainer(prev, sourceContainer, active.id);
          if (!removedRes.removed) return prev;
          const items = [removedRes.removed];
          return insertIntoContainer(removedRes.nextTree, targetContainer, targetIndex ?? 0, items);
        });
      }
      return;
    }

    // Inserting from palette
    if (activeData?.type === "palette-item") {
      const toAdd = rekeyBlocks(activeData.blocks);
      if (!toAdd.length) return;
      setBlocks((prev) => insertIntoContainer(prev, targetContainer, targetIndex ?? getContainerChildren(prev, targetContainer).length, toAdd));
    }
  }

  function handleDragStart(event) {
    const { active } = event;
    if (!active) return;
    const data = active.data?.current;
    if (!data) return;
    setActiveDrag({ id: active.id, ...data });
    const rect = active?.rect?.current?.initial || active?.rect?.current || null;
    if (rect) {
      setDragRect({ width: Math.max(32, rect.width), height: Math.max(28, rect.height) });
    } else {
      setDragRect(null);
    }
  }

  function handleDragCancel() {
    setActiveDrag(null);
    setHoverTarget(null);
    setDragRect(null);
  }

  function getBlockColor(kind) {
    switch (kind) {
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
  }

  return (
    <div className="w-full max-w-[1200px] mx-auto flex flex-col gap-6">
      <header className="flex items-center justify-between gap-4" />

      {isClient ? (
        <DndContext
          sensors={sensors}
          collisionDetection={safeCollisionDetection}
          onDragStart={handleDragStart}
          onDragOver={(event) => {
            const { active, over } = event;
            if (!active || !over) { setHoverTarget(null); return; }
            if (over.id === "palette-area") { setHoverTarget(null); return; }
            const activeData = active.data?.current;
            const overData = over.data?.current;
            let targetContainer = "root";
            let targetIndex = null;
            if (typeof over.id === "string" && over.id.startsWith("group-container:")) {
              targetContainer = `group:${over.id.slice("group-container:".length)}`;
              targetIndex = getContainerChildren(blocks, targetContainer).length;
            } else if (overData?.containerId) {
              targetContainer = overData.containerId;
              const targetChildren = getContainerChildren(blocks, targetContainer);
              const idx = targetChildren.findIndex((x) => x.id === over.id);
              targetIndex = idx === -1 ? targetChildren.length : idx;
            } else if (over.id === "canvas-container") {
              targetContainer = "root";
              targetIndex = blocks.length;
            } else {
              const idx = blocks.findIndex((b) => b.id === over.id);
              targetContainer = "root";
              targetIndex = idx === -1 ? blocks.length : idx;
            }
            if (activeData?.type === "canvas-item" && typeof targetContainer === "string" && targetContainer.startsWith("group:")) {
              const targetGroupId = targetContainer.slice("group:".length);
              if (active.id === targetGroupId) { setHoverTarget(null); return; }
              const activeBlock = findBlockById(blocks, active.id);
              if (activeBlock && activeBlock.kind === "group" && groupContainsGroup(blocks, activeBlock.id, targetGroupId)) {
                setHoverTarget(null); return;
              }
            }
            setHoverTarget({ containerId: targetContainer, index: targetIndex ?? 0 });
          }}
          onDragEnd={(e) => { handleDragEnd(e); setActiveDrag(null); setHoverTarget(null); setDragRect(null); }}
          onDragCancel={handleDragCancel}
          modifiers={[(args) => {
            const type = args.active?.data?.current?.type;
            return type === "palette-item" ? snapCenterToCursor(args) : args.transform;
          }]}
        >
          <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6 items-start">
            <Palette onReplacePreset={onLoadPreset} onAppendPreset={onAppendPreset} onAddBlocks={(b) => { markBuilderOrigin(); onAddBlocks(b); }} language={language} currentRegex={effectiveRegex} />
            <div className="flex flex-col gap-6">
              <Canvas
                blocks={blocks}
                hoverTarget={hoverTarget}
                dragRect={dragRect}
                setBlocks={(updater) => { markBuilderOrigin(); setBlocks(updater); }}
                onAddBlocks={(b) => { markBuilderOrigin(); onAddBlocks(b); }}
                onClear={() => { markBuilderOrigin(); onClear(); }}
                onHoverBlock={setHoveredBlockId}
                // Only allow chip overlay on touch devices (quantifier editor is separate and always available)
                canToggleOverlay={typeof window !== "undefined" && ((window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || ("ontouchstart" in window) || (navigator && navigator.maxTouchPoints > 0))}
              />
              <OutputControls
                regex={effectiveRegex}
                manualSource={manualSource}
                setManualSource={setManualSourceFromUser}
                manualInvalid={manualInvalid}
                placeholderSource={regex.source}
                language={language}
                setLanguage={(val) => { markBuilderOrigin(); setLanguage(val); }}
                flags={flags}
                onFlagsChange={(key, value) => { markBuilderOrigin(); setFlags((f) => ({ ...f, [key]: value })); }}
                hoveredBlockId={hoveredBlockId}
              />
            </div>
          </div>
          <DragOverlay>
            {activeDrag ? (
              activeDrag.type === "palette-item" ? (
                <button
                  className="text-left rounded-md px-3 py-2 text-sm border border-black/10 dark:border-white/10 text-slate-900 shadow ring-2 ring-blue-500/70 ring-offset-2"
                  style={{ backgroundColor: activeDrag.bg }}
                  type="button"
                >
                  {activeDrag.label}
                </button>
              ) : (
                (() => {
                  const b = findBlockById(blocks, activeDrag.id);
                  if (!b) return null;
                  return (
                    <span
                      className="relative rounded-md px-3 py-2 pr-7 text-sm border border-black/10 dark:border-white/10 text-slate-800 shadow ring-2 ring-blue-500/70 ring-offset-2"
                      style={{ backgroundColor: getBlockColor(b.kind) }}
                    >
                      {b.kind}
                    </span>
                  );
                })()
              )
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6 items-start">
          <aside className="rounded-lg border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 backdrop-blur p-4">
            <h2 className="font-medium">Palette</h2>
            <p className="text-sm opacity-60">Loading…</p>
          </aside>
          <section className="min-h-[220px] rounded-lg border border-dashed border-black/15 dark:border-white/20 bg-white/40 dark:bg-white/5 backdrop-blur p-4">
            <h2 className="font-medium">Canvas</h2>
            <p className="text-sm opacity-60 mt-2">Loading…</p>
          </section>
        </div>
      )}

      <LiveTester regex={effectiveRegex} sample={sample} setSample={setSample} />
    </div>
  );
}


