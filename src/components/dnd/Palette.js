"use client";

import { useRef } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Presets } from "@/lib/regex/presets";
import { Blocks as B, Q } from "@/lib/regex/blocks";
import { toast } from "sonner";
import { ListRestart } from "lucide-react";

const PALETTE_ITEMS = [
  { id: "literal", label: "Literal", data: () => [B.literal("")] },
  { id: "digit", label: "Digit \\d", data: () => [B.digit()] },
  { id: "word", label: "Word \\w", data: () => [B.word()] },
  { id: "space", label: "Space \\s", data: () => [B.whitespace()] },
  { id: "any", label: "Any .", data: () => [B.any()] },
  { id: "group", label: "Group (...) ", data: () => [B.group([B.literal("item")])] },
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

function DraggablePaletteItem({ id, label, bg }) {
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
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-id={id}
      className="text-left rounded-md px-3 py-2 text-sm border border-black/10 dark:border-white/10 hover:scale-[1.02] active:scale-[0.98] transition text-slate-900"
      style={{ backgroundColor: bg, ...style }}
      type="button"
    >
      {label}
    </button>
  );
}

export default function Palette({ onLoadPreset }) {
  const containerRef = useRef(null);

  return (
    <aside className="rounded-lg border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-4">
      <h2 className="font-medium">Palette</h2>
      <div ref={containerRef} className="grid grid-cols-2 gap-2">
        {PALETTE_ITEMS.map((item, idx) => (
          <DraggablePaletteItem key={item.id} id={item.id} label={item.label} bg={pastel[idx % pastel.length]} />
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium opacity-70">Presets</h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(Presets).map((k) => (
            <button
              key={k}
              className="rounded-md bg-black/5 dark:bg-white/10 px-3 py-2 text-sm inline-flex items-center gap-2"
              type="button"
              onClick={() => { onLoadPreset(k); toast.success(`Preset loaded: ${k}`); }}
            >
              <ListRestart size={16} aria-hidden="true" />
              <span aria-hidden>{k}</span>
              <span className="sr-only">Load preset {k}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}


