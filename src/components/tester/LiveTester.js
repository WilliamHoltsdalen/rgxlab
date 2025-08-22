"use client";

import { useMemo } from "react";

export default function LiveTester({ regex, sample, setSample }) {
  const re = useMemo(() => {
    try {
      const flags = regex.flags?.replace(/[^gimsuy]/g, "") ?? "";
      return new RegExp(regex.body || "", flags);
    } catch {
      return null;
    }
  }, [regex]);

  const result = useMemo(() => {
    if (!re) return { ok: false, matches: [] };
    if (!sample) return { ok: true, matches: [] };
    // Ensure global regex for matchAll scanning, but keep displayed flags unchanged
    const scan = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    const matches = Array.from(sample.matchAll(scan)).map((m) => ({ index: m.index ?? 0, text: m[0] }));
    return { ok: true, matches };
  }, [re, sample]);

  return (
    <section className="rounded-lg border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-3">
      <h2 className="font-medium">Live tester</h2>
      <textarea
        className="min-h-[120px] rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm"
        value={sample}
        onChange={(e) => setSample(e.target.value)}
      />
      <div className="text-sm">
        <div className="opacity-70 mb-1">Matches</div>
        {result.ok ? (
          <div className="flex flex-wrap gap-2">
            {result.matches.length === 0 ? <span className="opacity-60">No matches</span> :
              result.matches.map((m, i) => (
                <span key={`${m.index}-${i}`} className="rounded-full bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-200 px-2 py-0.5 text-xs border border-green-300/40 dark:border-green-700/40">
                  {m.text}
                </span>
              ))
            }
          </div>
        ) : (
          <div className="text-red-600">Invalid regex</div>
        )}
      </div>
    </section>
  );
}


