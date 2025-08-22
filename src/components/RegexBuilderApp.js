"use client";

import { useMemo, useState, useCallback } from "react";
import Palette from "./dnd/Palette";
import Canvas from "./dnd/Canvas";
import LiveTester from "./tester/LiveTester";
import OutputControls from "./tester/OutputControls";
import { Presets } from "@/lib/regex/presets";
import { buildRegex } from "@/lib/regex/builder";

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
  const [language, setLanguage] = useState("javascript");
  const [flags, setFlags] = useState({ i: true, m: false, s: false, u: true, g: false, y: false });
  const [blocks, setBlocks] = useState([]);
  const [sample, setSample] = useState("Try dragging blocks and test here. Email: test@example.com");

  const regex = useMemo(() => buildRegex(language, blocks, { flags }), [language, blocks, flags]);

  const onAddBlocks = useCallback((newBlocks) => {
    setBlocks((prev) => [...prev, ...newBlocks]);
  }, []);

  const onClear = useCallback(() => setBlocks([]), []);

  const onLoadPreset = useCallback((name) => {
    const factory = Presets[name];
    if (factory) setBlocks(factory());
  }, []);

  return (
    <div className="w-full max-w-[1200px] mx-auto flex flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">RGX Lab</h1>
        <div className="flex items-center gap-3">
          <select
            aria-label="Language"
            className="rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-black px-3 py-2 text-sm"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
          <div className="flex items-center gap-2 text-sm">
            {(["i", "m", "s", "u", "g", "y"]).map((k) => (
              <label key={k} className="flex items-center gap-1">
                <input type="checkbox" checked={Boolean(flags[k])} onChange={(e) => setFlags((f) => ({ ...f, [k]: e.target.checked }))} />
                <span>{k}</span>
              </label>
            ))}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6 items-start">
        <Palette onLoadPreset={onLoadPreset} />
        <Canvas blocks={blocks} setBlocks={setBlocks} onAddBlocks={onAddBlocks} onClear={onClear} />
      </div>

      <OutputControls regex={regex} />

      <LiveTester regex={regex} sample={sample} setSample={setSample} />
    </div>
  );
}


