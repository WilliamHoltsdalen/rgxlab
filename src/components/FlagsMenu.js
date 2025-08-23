"use client";

import * as Popover from "@radix-ui/react-popover";
import * as Switch from "@radix-ui/react-switch";
import { motion } from "framer-motion";

const FLAG_INFO = [
  { key: "i", label: "Ignore case", desc: "i" },
  { key: "m", label: "Multiline ^ and $", desc: "m" },
  { key: "s", label: "Dotall . matches newlines", desc: "s" },
  { key: "u", label: "Unicode mode", desc: "u" },
  { key: "g", label: "Global search", desc: "g" },
  { key: "y", label: "Sticky search", desc: "y" },
];

export default function FlagsMenu({ flags, onChange }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <motion.button
          type="button"
          className="rounded-md px-3 py-2 text-sm border border-border bg-card hover:bg-card/70"
          whileHover={{ scale: 1.05, y: -1 }}
          whileTap={{ scale: 0.96, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          Flags
        </motion.button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} className="rounded-lg border border-border bg-card p-3 shadow-lg">
          <div className="flex flex-col gap-2 min-w-[240px]">
            {FLAG_INFO.map((f) => {
              const checked = Boolean(flags?.[f.key]);
              return (
                <label key={f.key} className="flex items-center justify-between gap-4 text-sm">
                  <div className="flex-1">
                    <div className="font-medium text-foreground">{f.label}</div>
                    <div className="text-xs text-foreground/60">/{f.desc}/</div>
                  </div>
                  <Switch.Root
                    checked={checked}
                    onCheckedChange={(val) => onChange(f.key, Boolean(val))}
                    className="relative h-[22px] w-[40px] cursor-pointer rounded-full bg-foreground/20 data-[state=checked]:bg-foreground outline-none transition-colors"
                    aria-label={f.label}
                  >
                    <Switch.Thumb className="block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-card shadow transition-transform data-[state=checked]:translate-x-[20px]" />
                  </Switch.Root>
                </label>
              );
            })}
          </div>
          <Popover.Arrow className="fill-[var(--border)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}


