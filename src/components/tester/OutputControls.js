"use client";

import { useState, useEffect, useRef } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import SettingsMenu from "@/components/SettingsMenu";
import ActionsMenu from "@/components/ActionsMenu";

export default function OutputControls({
  regex,
  manualSource,
  setManualSource,
  manualInvalid,
  placeholderSource,
  language,
  setLanguage,
  flags,
  onFlagsChange,
  hoveredBlockId,
}) {
  const [burstKey, setBurstKey] = useState(0);
  const textareaRef = useRef(null);
  
  // Auto-resize textarea when content changes
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [regex.body, manualSource, hoveredBlockId]);
  
  // Function to render regex with highlighting
  const renderHighlightedRegex = () => {
    if (!regex.positions || !hoveredBlockId) {
      return manualSource || placeholderSource || regex.source || "";
    }
    
    const position = regex.positions.find(p => p.blockId === hoveredBlockId);
    if (!position) {
      return manualSource || placeholderSource || regex.source || "";
    }
    
    // Always use the body that the positions were calculated from
    const text = regex.body || "";
    const before = text.slice(0, position.start);
    const highlighted = text.slice(position.start, position.end);
    const after = text.slice(position.end);
    
    return (
      <div className="w-full bg-transparent text-sm font-mono break-all cursor-text">
        <span>{before}</span>
        <span className="bg-yellow-200 dark:bg-yellow-800/50 px-1 rounded">{highlighted}</span>
        <span>{after}</span>
      </div>
    );
  };
  
  const copy = async () => {
    try {
      const textToCopy = manualSource && manualSource.length > 0 ? manualSource : (placeholderSource || regex.source || "");
      await navigator.clipboard.writeText(textToCopy);
      toast.success("Copied regex to clipboard");
      // trigger a little confetti burst
      setBurstKey((k) => k + 1);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  return (
    <section className={`rounded-lg border bg-card/60 backdrop-blur p-4 flex flex-col gap-2 ${manualInvalid ? "border-red-500" : "border-border"}`}>
      <div className="flex items-center justify-between gap-3">
        <label className="text-xs tracking-wide opacity-60" htmlFor="regex-output">Regex Output</label>
        <div className="flex items-center gap-2">
          <SettingsMenu language={language} setLanguage={setLanguage} flags={flags} onFlagsChange={onFlagsChange} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          {hoveredBlockId && regex.positions ? (
            renderHighlightedRegex()
          ) : (
            <div className="w-full">
              <textarea
                ref={textareaRef}
                value={manualSource || regex.body || ""}
                onChange={(e) => setManualSource(e.target.value)}
                className="w-full bg-transparent text-sm font-mono break-all cursor-text select-all border-none outline-none p-0 resize-none overflow-hidden"
                onClick={(e) => e.target.select()}
                placeholder={placeholderSource || regex.source || ""}
                rows={1}
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="relative inline-block">
            <motion.button className="rounded-md bg-foreground text-background px-3 py-2 text-sm inline-flex items-center gap-2" type="button" onClick={copy} whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.96, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
              <Copy size={16} aria-hidden="true" />
              <span className="sr-only">Copy</span>
              <span aria-hidden>Copy</span>
            </motion.button>
            {/* confetti burst anchored to copy button */}
            <motion.div
              key={burstKey}
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.8, times: [0, 0.15, 1] }}
              aria-hidden
            >
              {[...Array(18)].map((_, i) => {
                const angle = (i / 18) * Math.PI * 2;
                const radius = (16 + (i % 5) * 3) * 3; // 48..84px
                const dx = Math.cos(angle) * radius;
                const dy = Math.sin(angle) * radius;
                const size = 3 + (i % 4); // 3..6px
                const color = ["#60a5fa", "#34d399", "#f472b6", "#f59e0b", "#22d3ee"][i % 5];
                return (
                  <motion.span
                    key={i}
                    className="absolute"
                    style={{
                      left: "50%",
                      top: "50%",
                      width: `${size}px`,
                      height: `${size}px`,
                      backgroundColor: color,
                      borderRadius: 1,
                      transform: "translate(-50%, -50%)",
                    }}
                    initial={{ x: 0, y: 0, scale: 0.6, rotate: 0, opacity: 0 }}
                    animate={{ x: dx, y: dy, scale: [0.6, 1, 0.6], rotate: [0, 120, 240], opacity: [0, 1, 0] }}
                    transition={{ duration: 0.8, ease: "easeOut", delay: i * 0.01 }}
                  />
                );
              })}
            </motion.div>
          </span>
          <ActionsMenu />
        </div>
      </div>
      {manualInvalid ? (
        <div className="text-xs text-red-600">Invalid regex</div>
      ) : null}
    </section>
  );
}


