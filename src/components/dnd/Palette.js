"use client";

import { useRef, useState, useMemo, useEffect } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Presets } from "@/lib/regex/presets";
import { buildRegex } from "@/lib/regex/builder";
import { Blocks as B, Q } from "@/lib/regex/blocks";
import { toast } from "sonner";
import { LayoutTemplate, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const PALETTE_ITEMS = [
  { id: "literal", label: "Literal", data: () => [B.literal("")] },
  { id: "digit", label: "Digit \\d", data: () => [B.digit()] },
  { id: "word", label: "Word \\w", data: () => [B.word()] },
  { id: "space", label: "Space \\s", data: () => [B.whitespace()] },
  { id: "any", label: "Any .", data: () => [B.any()] },
  { id: "group", label: "Group (...) ", data: () => [B.group()] },
  { id: "charset", label: "Charset []", data: () => [B.charset([""])] },
  { id: "choice", label: "Choice |", data: () => [B.choice([[]])] },
  { id: "start", label: "Start ^", data: () => [B.start()] },
  { id: "end", label: "End $", data: () => [B.end()] },
  { id: "oneOrMore", label: "Quant +", data: () => [B.withQuant(B.word(), Q.oneOrMore())] },
  { id: "optional", label: "Quant ?", data: () => [B.withQuant(B.word(), Q.optional())] },
];

const pastel = [
  "#E3F2FD", // blue-50
  "#E8F5E9", // green-50
  "#FFF3E0", // orange-50
  "#F3E5F5", // purple-50
  "#FCE4EC", // pink-50
  "#E0F7FA", // cyan-50
];

function DraggablePaletteItem({ id, label, bg, onAdd, showAdd }) {
  const item = PALETTE_ITEMS.find((p) => p.id === id);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${id}`,
    data: { type: "palette-item", id, label, bg, blocks: item ? item.data() : [] },
  });
  const style = {
    opacity: isDragging ? 0 : 1,
    cursor: isDragging ? "grabbing" : "grab",
  };
  return (
    <div className="relative">
      <motion.button
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        data-id={id}
        className="text-left rounded-md px-3 py-2 text-sm border border-border transition text-slate-900 w-full"
        style={{ backgroundColor: bg, ...style }}
        type="button"
        whileHover={{ scale: 1.06, y: -1 }}
        whileTap={{ scale: 0.96, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        {label}
      </motion.button>
      {showAdd ? (
        <motion.button
          type="button"
          aria-label={`Add ${label} to canvas`}
          title={`Add ${label}`}
          className="absolute -right-2 -top-2 rounded-full border border-border bg-card text-foreground p-1 shadow"
          onClick={(e) => {
            e.stopPropagation();
            if (typeof onAdd === "function") {
              const blocks = item ? item.data() : [];
              onAdd(blocks);
            }
          }}
          whileHover={{ scale: 1.06, y: -1 }}
          whileTap={{ scale: 0.96, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <Plus size={14} aria-hidden="true" />
          <span className="sr-only">Add</span>
        </motion.button>
      ) : null}
    </div>
  );
}

export default function Palette({ onReplacePreset, onAppendPreset, onAddBlocks, language, currentRegex }) {
  const containerRef = useRef(null);
  const [loadedPreset, setLoadedPreset] = useState("");
  const [dialogPreset, setDialogPreset] = useState("");
  const { setNodeRef: setPaletteDropRef } = useDroppable({ id: "palette-area" });
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => {
    try {
      const hasCoarse = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      const hasTouch = typeof window !== "undefined" && ("ontouchstart" in window || (navigator && navigator.maxTouchPoints > 0));
      setIsTouch(Boolean(hasCoarse || hasTouch));
    } catch {
      setIsTouch(false);
    }
  }, []);
  const activePreset = useMemo(() => {
    try {
      const body = String(currentRegex?.body ?? "");
      const flags = String(currentRegex?.flags ?? "");
      for (const name of Object.keys(Presets)) {
        const blocks = Presets[name]();
        const built = buildRegex(language || "javascript", blocks, { flags: {} });
        if (built.body === body) {
          return name;
        }
      }
      return "";
    } catch {
      return "";
    }
  }, [currentRegex?.body, currentRegex?.flags, language]);

  return (
    <aside ref={setPaletteDropRef} className="rounded-lg border border-border bg-card/60 backdrop-blur p-4 flex flex-col gap-4">
      <h2 className="font-medium">Palette</h2>
      <div ref={containerRef} className="grid grid-cols-2 gap-2">
        {PALETTE_ITEMS.map((item, idx) => (
          <DraggablePaletteItem
            key={item.id}
            id={item.id}
            label={item.label}
            bg={pastel[idx % pastel.length]}
            onAdd={(blocks) => {
              if (typeof onAddBlocks === "function") {
                onAddBlocks(blocks);
              }
            }}
            showAdd={isTouch}
          />
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium opacity-70">Presets</h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(Presets).map((k) => (
            <motion.button
              key={k}
              className={`rounded-md w-full min-w-0 overflow-hidden px-3 py-2 text-sm inline-flex items-center gap-2 justify-start ${activePreset === k ? "border-2 border-blue-500 bg-blue-500/5 dark:border-blue-400" : "border border-border bg-card/10"}`}
              type="button"
              onClick={() => { setDialogPreset(k); }}
              whileHover={{ scale: 1.06, y: -1 }}
              whileTap={{ scale: 0.96, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <motion.span key={`icon-${k}-${loadedPreset === k}`} initial={false} animate={loadedPreset === k ? { rotate: [0, 360] } : { rotate: 0 }} transition={{ duration: 0.4 }}>
                <LayoutTemplate size={16} aria-hidden="true" />
              </motion.span>
              <span aria-hidden className="truncate flex-1" title={k}>{k}</span>
              <span className="sr-only">Load preset {k}</span>
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {dialogPreset ? (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="preset-dialog-title"
                className="relative z-10 w-full max-w-sm rounded-lg border border-border bg-card p-4 shadow-lg"
                initial={{ y: 8, opacity: 0, scale: 0.98 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 8, opacity: 0, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <h3 id="preset-dialog-title" className="text-base font-medium">Load preset “{dialogPreset}”?</h3>
                <p className="mt-1 text-sm opacity-80">Choose how to apply this preset to the canvas.</p>
                <div className="mt-4 flex items-center justify-end gap-2">
                  <motion.button type="button" className="rounded-md px-3 py-1.5 text-sm border border-border" onClick={() => setDialogPreset("")} whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.96, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>Cancel</motion.button>
                  <motion.button type="button" className="rounded-md px-3 py-1.5 text-sm border border-border" onClick={() => { onAppendPreset(dialogPreset); toast.success(`Appended preset: ${dialogPreset}`); setLoadedPreset(dialogPreset); setDialogPreset(""); }} whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.96, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>Append</motion.button>
                  <motion.button type="button" className="rounded-md px-3 py-1.5 text-sm bg-foreground text-background" onClick={() => { onReplacePreset(dialogPreset); toast.success(`Replaced with preset: ${dialogPreset}`); setLoadedPreset(dialogPreset); setDialogPreset(""); }} whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.96, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>Replace</motion.button>
                </div>
              </motion.div>
            </div>
          </>
        ) : null}
      </AnimatePresence>
    </aside>
  );
}


