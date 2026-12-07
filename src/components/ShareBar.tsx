"use client";

import { Check, Link2, Printer } from "lucide-react";
import { useState } from "react";

export function ShareBar() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", window.location.href);
    }
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <button type="button" onClick={copy} className="btn-ghost !px-4 !py-2.5 !text-sm">
        {copied ? <Check className="size-4 text-ok" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        {copied ? "Link copied" : "Copy share link"}
      </button>
      <button type="button" onClick={() => window.print()} className="btn-ghost !px-4 !py-2.5 !text-sm">
        <Printer className="size-4" aria-hidden /> Save as PDF
      </button>
      <span className="sr-only" aria-live="polite">{copied ? "Link copied to clipboard" : ""}</span>
    </div>
  );
}
