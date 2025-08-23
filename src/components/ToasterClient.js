"use client";

import { Toaster } from "sonner";
import { useEffect } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";

export default function ToasterClient() {
  useEffect(() => {
    toast.custom((t) => (
      <div className="rounded-md bg-blue-600 text-white px-3 py-2 text-sm shadow-lg flex items-start gap-3">
        <span>
          This app is under active development. Some features may be incomplete and bugs are expected.
        </span>
        <button
          type="button"
          className="ml-auto inline-flex items-center justify-center rounded-md hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/60 transition p-1"
          aria-label="Dismiss"
          onClick={() => { toast.dismiss(t); }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    ), { duration: Infinity, position: "top-right" });
  }, []);

  return <Toaster richColors closeButton position="top-right" />;
}


