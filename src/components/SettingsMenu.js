"use client";

import * as Popover from "@radix-ui/react-popover";
import * as Switch from "@radix-ui/react-switch";
import { motion } from "framer-motion";
import { Settings } from "lucide-react";

const FLAG_INFO = [
  { key: "i", label: "Ignore case", desc: "i" },
  { key: "m", label: "Multiline ^ and $", desc: "m" },
  { key: "s", label: "Dotall . matches newlines", desc: "s" },
  { key: "u", label: "Unicode mode", desc: "u" },
  { key: "g", label: "Global search", desc: "g" },
  { key: "y", label: "Sticky search", desc: "y" },
];

const LANGS = [
  { id: "javascript", label: "JavaScript", short: "JS" },
  { id: "python", label: "Python", short: "Py" },
  { id: "java", label: "Java", short: "Java" },
  { id: "ruby", label: "Ruby", short: "Ruby" },
  { id: "php", label: "PHP", short: "PHP" },
  { id: "go", label: "Go (RE2)", short: "Go" },
  { id: "dotnet", label: ".NET", short: ".NET" },
];

function enabledFlagsSummary(flags) {
  try {
    const order = ["i", "m", "s", "u", "g", "y"];
    return order.filter((k) => Boolean(flags?.[k])).join("");
  } catch {
    return "";
  }
}

function languageShort(id) {
  const found = LANGS.find((l) => l.id === id);
  return found ? found.short : "";
}

export default function SettingsMenu({ language, setLanguage, flags, onFlagsChange }) {
  const summary = `${languageShort(language)}${enabledFlagsSummary(flags) ? " · " + enabledFlagsSummary(flags) : ""}`;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <motion.button
          type="button"
          className="rounded-md px-2 py-1.5 text-sm border border-border bg-card hover:bg-card/70 inline-flex items-center gap-2"
          whileHover={{ scale: 1.05, y: -1 }}
          whileTap={{ scale: 0.96, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          aria-label="Settings"
        >
          <Settings size={16} aria-hidden="true" />
          <span className="text-xs opacity-80">{summary}</span>
        </motion.button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} className="rounded-lg border border-border bg-card p-3 shadow-lg w-[260px]">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs opacity-70">Language</label>
              <select
                aria-label="Language"
                className="rounded-md border border-border bg-card px-2 py-1 text-xs text-foreground"
                value={language}
                onChange={(e) => setLanguage && setLanguage(e.target.value)}
              >
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
            </div>
            <div className="h-px bg-[var(--border)]" />
            <div className="flex flex-col gap-2">
              {FLAG_INFO.map((f) => {
                const checked = Boolean(flags?.[f.key]);
                return (
                  <label key={f.key} className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex-1">
                      <div className="font-medium text-foreground text-xs">{f.label}</div>
                      <div className="text-[10px] text-foreground/60">/{f.desc}/</div>
                    </div>
                    <Switch.Root
                      checked={checked}
                      onCheckedChange={(val) => onFlagsChange && onFlagsChange(f.key, Boolean(val))}
                      className="relative h-[22px] w-[40px] cursor-pointer rounded-full bg-foreground/20 data-[state=checked]:bg-foreground outline-none transition-colors"
                      aria-label={f.label}
                    >
                      <Switch.Thumb className="block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-card shadow transition-transform data-[state=checked]:translate-x-[20px]" />
                    </Switch.Root>
                  </label>
                );
              })}
            </div>
          </div>
          <Popover.Arrow className="fill-[var(--border)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}


