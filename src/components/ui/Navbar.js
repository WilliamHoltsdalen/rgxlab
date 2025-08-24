"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Github, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const navVariants = {
  hidden: { opacity: 0, y: -20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut", staggerChildren: 0.08 },
  },
};

const itemVariants = { hidden: { opacity: 0, y: -8 }, visible: { opacity: 1, y: 0 } };

export default function Navbar() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = (resolvedTheme ?? theme) === "dark";

  return (
    <motion.div className="fixed inset-x-0 top-0 z-50" initial="hidden" animate="visible" variants={navVariants}>
      <div className="mx-auto w-full max-w-[1200px] px-3 py-3">
        <motion.div
          className="flex items-center justify-between rounded-2xl border border-border bg-card/60 backdrop-blur-lg px-3 py-2"
          whileHover={{ scale: 1.01 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 400 }}>
            <Link href="/" className="flex items-center gap-2 px-2" aria-label="RGX Lab home">
              {(() => {
                const logoSrc = mounted ? (isDark ? "/logo_dark.svg" : "/logo_light.svg") : "/logo_light.svg";
                return <Image src={logoSrc} alt="RGX Lab" width={125} height={40} />;
              })()}
            </Link>
          </motion.div>

          <motion.nav className="hidden gap-2 sm:flex items-center" variants={navVariants}>
            <motion.div variants={itemVariants} whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400 }}>
              <a
                href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions"
                target="_blank"
                rel="noopener"
                className="inline-flex items-center rounded-lg px-3 py-1.5 text-sm text-foreground/80 hover:bg-foreground/10 hover:text-foreground"
              >
                MDN Docs
              </a>
            </motion.div>
            <motion.div variants={itemVariants} whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }} transition={{ type: "spring", stiffness: 400 }}>
              <button
                type="button"
                onClick={() => {
                  const testerElement = document.querySelector('[data-testid="live-tester"]') || 
                    document.querySelector('.live-tester') ||
                    document.querySelector('section:last-child');
                  if (testerElement) {
                    testerElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="inline-flex items-center rounded-lg px-3 py-1.5 text-sm text-foreground/80 hover:bg-foreground/10 hover:text-foreground"
              >
                Live Tester
              </button>
            </motion.div>
          </motion.nav>

          <motion.div className="flex items-center gap-1" variants={navVariants}>
            {mounted && (
              <motion.button
                type="button"
                aria-label="Toggle theme"
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className="rounded-lg p-2 text-foreground/80 hover:bg-foreground/10 hover:text-foreground"
                variants={itemVariants}
                whileHover={{ scale: 1.1, y: -2 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 400 }}
              
              >
                {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
              </motion.button>
            )}
            <motion.a
              href="https://github.com/WilliamHoltsdalen/rgxlab"
              target="_blank"
              rel="noopener"
              className="rounded-lg p-2 text-foreground/80 hover:bg-foreground/10 hover:text-foreground"
              variants={itemVariants}
              whileHover={{ scale: 1.1, y: -2 }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 400 }}
              aria-label="GitHub"
            >
              <Github size={18} />
            </motion.a>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}


