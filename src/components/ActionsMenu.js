"use client";

import * as Popover from "@radix-ui/react-popover";
import { motion } from "framer-motion";
import { Share2, Link as LinkIcon, Save } from "lucide-react";

export default function ActionsMenu() {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <motion.button
          type="button"
          className="rounded-md p-2 text-sm border border-border bg-card hover:bg-card/70 inline-flex items-center"
          aria-label="Actions"
          whileHover={{ scale: 1.05, y: -1 }}
          whileTap={{ scale: 0.96, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <Share2 size={16} aria-hidden="true" />
        </motion.button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} className="rounded-lg border border-border bg-card p-2 shadow-lg w-[220px]">
          <div className="flex flex-col">
            <button type="button" className="text-left px-2 py-2 text-sm rounded hover:bg-foreground/10 inline-flex items-center gap-2">
              <Share2 size={14} />
              <span>Publish (coming soon)</span>
            </button>
            <button type="button" className="text-left px-2 py-2 text-sm rounded hover:bg-foreground/10 inline-flex items-center gap-2">
              <LinkIcon size={14} />
              <span>Share url (coming soon)</span>
            </button>
            <button type="button" className="text-left px-2 py-2 text-sm rounded hover:bg-foreground/10 inline-flex items-center gap-2">
              <Save size={14} />
              <span>Save (coming soon)</span>
            </button>
          </div>
          <Popover.Arrow className="fill-[var(--border)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}


