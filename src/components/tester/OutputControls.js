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
      <div className="font-mono text-sm overflow-x-auto">{regex.source}</div>
      <button className="shrink-0 rounded-md bg-black text-white dark:bg-white dark:text-black px-3 py-2 text-sm" type="button" onClick={copy}>
        Copy
      </button>
    </section>
  );
}


