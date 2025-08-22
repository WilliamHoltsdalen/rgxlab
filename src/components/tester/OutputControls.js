"use client";

export default function OutputControls({ regex }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(regex.source || "");
    } catch {
      // noop
    }
  };

  return (
    <section className="rounded-lg border border-black/10 dark:border-white/15 bg-white/60 dark:bg-white/5 backdrop-blur p-4 flex items-center justify-between gap-3">
      <div className="flex flex-col gap-1 min-w-0">
        <div className="text-xs tracking-wide opacity-60">Output</div>
        <div className="font-mono text-sm overflow-x-auto">{regex.source}</div>
      </div>
      <div className="flex items-center gap-2">
        <button className="shrink-0 rounded-md bg-black text-white dark:bg-white dark:text-black px-3 py-2 text-sm" type="button" onClick={copy}>
          Copy
        </button>
        <button
          className="shrink-0 rounded-md px-3 py-2 text-sm border border-black/20 dark:border-white/20 text-black/50 dark:text-white/50 cursor-not-allowed"
          type="button"
          disabled
          aria-disabled="true"
          title="Publish to library (coming soon)"
        >
          Publish
        </button>
      </div>
    </section>
  );
}


