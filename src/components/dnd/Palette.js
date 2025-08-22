"use client";

import { useEffect, useRef } from "react";
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { Presets } from "@/lib/regex/presets";
import { Blocks as B, Q } from "@/lib/regex/blocks";

const PALETTE_ITEMS = [
  { id: "literal", label: "Literal", data: () => [B.literal("abc")] },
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

export default function Palette({ onLoadPreset }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cleanups = Array.from(container.querySelectorAll("[data-draggable='true']")).map((el) =>
      draggable({
        element: el,
        getInitialData: () => {
          const id = el.getAttribute("data-id");
          const item = PALETTE_ITEMS.find((p) => p.id === id);
          return { type: "palette-item", id, blocks: item ? item.data() : [] };
        },
      })
    );
    return () => cleanups.forEach((fn) => fn());
  }, []);

  return (
    <aside className="rounded-lg border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-4">
      <h2 className="font-medium">Palette</h2>
      <div ref={containerRef} className="grid grid-cols-2 gap-2">
        {PALETTE_ITEMS.map((item, idx) => (
          <button
            key={item.id}
            data-draggable="true"
            data-id={item.id}
            className="text-left rounded-md px-3 py-2 text-sm border border-black/10 dark:border-white/10 hover:scale-[1.02] active:scale-[0.98] transition text-slate-900"
            style={{ backgroundColor: pastel[idx % pastel.length] }}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium opacity-70">Presets</h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(Presets).map((k) => (
            <button key={k} className="rounded-md bg-black/5 dark:bg-white/10 px-3 py-2 text-sm" type="button" onClick={() => onLoadPreset(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}


