"use client";

export default function OutputControls({ regex, manualSource, setManualSource, manualInvalid, placeholderSource }) {
  const copy = async () => {
    try {
      const textToCopy = manualSource && manualSource.length > 0 ? manualSource : (placeholderSource || regex.source || "");
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      // noop
    }
  };

  return (
    <section className={`rounded-lg border bg-white/60 dark:bg-white/5 backdrop-blur p-4 flex flex-col gap-2 ${manualInvalid ? "border-red-500" : "border-black/10 dark:border-white/15"}`}>
      <label className="text-xs tracking-wide opacity-60" htmlFor="regex-output">Regex Output</label>
      <div className="flex items-center gap-3">
        <input
          id="regex-output"
          className={`font-mono text-sm w-full rounded-md px-3 py-2 bg-transparent border ${manualInvalid ? "border-red-500" : "border-black/10 dark:border-white/15"}`}
          value={manualSource}
          onChange={(e) => setManualSource(e.target.value)}
          placeholder={placeholderSource}
          aria-invalid={manualInvalid || undefined}
        />
        <div className="flex items-center gap-2 shrink-0">
          <button className="rounded-md bg-black text-white dark:bg-white dark:text-black px-3 py-2 text-sm" type="button" onClick={copy}>
            Copy
          </button>
          <button
            className="rounded-md px-3 py-2 text-sm border border-black/20 dark:border-white/20 text-black/50 dark:text-white/50 cursor-not-allowed"
            type="button"
            disabled
            aria-disabled="true"
            title="Publish to library (coming soon)"
          >
            Publish
          </button>
        </div>
      </div>
      {manualInvalid ? (
        <div className="text-xs text-red-600">Invalid regex</div>
      ) : null}
    </section>
  );
}


