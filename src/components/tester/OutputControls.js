"use client";

import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function OutputControls({ regex, manualSource, setManualSource, manualInvalid, placeholderSource }) {
  const copy = async () => {
    try {
      const textToCopy = manualSource && manualSource.length > 0 ? manualSource : (placeholderSource || regex.source || "");
      await navigator.clipboard.writeText(textToCopy);
      toast.success("Copied regex to clipboard");
    } catch {
      toast.error("Failed to copy to clipboard");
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
          <motion.button className="rounded-md bg-black text-white dark:bg-white dark:text-black px-3 py-2 text-sm inline-flex items-center gap-2" type="button" onClick={copy} whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.96, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
            <Copy size={16} aria-hidden="true" />
            <span className="sr-only">Copy</span>
            <span aria-hidden>Copy</span>
          </motion.button>
          <motion.button
            className="rounded-md px-3 py-2 text-sm border border-black/20 dark:border-white/20 text-black/50 dark:text-white/50 cursor-not-allowed inline-flex items-center gap-2"
            type="button"
            disabled
            aria-disabled="true"
            title="Publish to library (coming soon)"
            whileHover={{ scale: 1.04, y: -0.5 }}
            whileTap={{ scale: 0.98, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Share2 size={16} aria-hidden="true" />
            <span aria-hidden>Publish</span>
            <span className="sr-only">Publish (coming soon)</span>
          </motion.button>
        </div>
      </div>
      {manualInvalid ? (
        <div className="text-xs text-red-600">Invalid regex</div>
      ) : null}
    </section>
  );
}


