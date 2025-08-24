"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const container = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut", staggerChildren: 0.06 },
  },
};

const item = { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } };

export default function Footer() {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const year = new Date().getFullYear();

  useEffect(() => setMounted(true), []);

  const isDark = (resolvedTheme ?? theme) === "dark";

  return (
    <footer className="mt-20 border-t border-border bg-card/40 backdrop-blur">
      <motion.div
        className="mx-auto w-full max-w-[1200px] px-3 py-10"
        initial="hidden"
        animate="visible"
        variants={container}
      >
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-3">
          <motion.div className="space-y-3" variants={item}>
            <Link href="/" className="flex items-center gap-2" aria-label="RGX Lab home">
              {(() => {
                const logoSrc = mounted ? (isDark ? "/logo_dark.svg" : "/logo_light.svg") : "/logo_light.svg";
                return <Image src={logoSrc} alt="RGX Lab" width={125} height={40} />;
              })()}
            </Link>
            <p className="text-sm text-foreground/70">
              Build, test, and learn regular expressions visually.
            </p>
          </motion.div>

          <motion.nav aria-label="Resources" className="space-y-3" variants={item}>
            <h3 className="text-xs font-medium uppercase tracking-wider text-foreground/60">Resources</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://github.com/WilliamHoltsdalen/rgxlab"
                  target="_blank"
                  rel="noopener"
                  className="text-foreground/80 hover:text-foreground"
                >
                  GitHub
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/WilliamHoltsdalen/rgxlab/releases"
                  target="_blank"
                  rel="noopener"
                  className="text-foreground/80 hover:text-foreground"
                >
                  Releases
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/WilliamHoltsdalen/rgxlab/blob/main/CONTRIBUTING.md"
                  target="_blank"
                  rel="noopener"
                  className="text-foreground/80 hover:text-foreground"
                >
                  Contributing
                </a>
              </li>
            </ul>
          </motion.nav>

          <motion.nav aria-label="Community" className="space-y-3" variants={item}>
            <h3 className="text-xs font-medium uppercase tracking-wider text-foreground/60">Community</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://github.com/WilliamHoltsdalen/rgxlab/issues/new?labels=bug&title=%5BBug%5D%3A+&body=URL%3A%20%5Bpaste%5D%0AUser%20agent%3A%20%5Bpaste%5D%0ASteps%20to%20reproduce%3A%0A1.%0A2.%0A3.%0AExpected%3A%0AActual%3A"
                  target="_blank"
                  rel="noopener"
                  className="text-foreground/80 hover:text-foreground"
                >
                  Report a bug
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/WilliamHoltsdalen/rgxlab/issues/new?labels=enhancement&title=%5BFeature%5D%3A+&body=%2A%2AProblem%2A%2A%0A%0A%2A%2AProposal%2A%2A%0A%0A%2A%2AUse%20case%2A%2A"
                  target="_blank"
                  rel="noopener"
                  className="text-foreground/80 hover:text-foreground"
                >
                  Request a feature
                </a>
              </li>
            </ul>
          </motion.nav>

          
        </div>

        <motion.div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-foreground/60 sm:flex-row" variants={item}>
          <p className="space-x-2">
            <span>© {year} RGX Lab</span>
            <a
              href="https://github.com/WilliamHoltsdalen/rgxlab/blob/main/LICENSE"
              className="text-foreground/80 hover:text-foreground"
            >
              Licensed under MIT
            </a>
          </p>
          <p>
            Made by {" "}
            <a
              href="https://github.com/WilliamHoltsdalen"
              target="_blank"
              rel="noopener"
              className="text-foreground/80 hover:text-foreground"
            >
              William Holtsdalen
            </a>
            .
          </p>
        </motion.div>
      </motion.div>
    </footer>
  );
}


