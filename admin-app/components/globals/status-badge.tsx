"use client";

import type * as React from "react";
import { cn } from "@lib/utils.ts";

export type StatusTone = "published" | "draft" | "unpublished" | "inactive";

export function resolveStatusTone(label: string): StatusTone {
  const normalized = label.trim().toLowerCase();
  if (/draft|unsaved|pending/.test(normalized)) return "draft";
  if (normalized.startsWith("unpublished")) return "unpublished";
  if (normalized.startsWith("published") || normalized === "active")
    return "published";
  return "inactive";
}

/**
 * Uses the foundation palette tokens defined in styles/colors.css
 * (note: colors.css resets --color-*: initial, so default Tailwind colors
 * like emerald/amber/red/zinc are disabled in this app).
 */
const TONE_STYLES: Record<StatusTone, { halo: string; dot: string }> = {
  published: {
    halo: "bg-lake-forest-300/25 dark:bg-lake-forest-100/25",
    dot: "bg-lake-forest-500 dark:bg-lake-forest-100",
  },
  draft: {
    halo: "bg-copper-500/20 dark:bg-copper-200/25",
    dot: "bg-copper-600 dark:bg-copper-200",
  },
  unpublished: {
    halo: "bg-bandana-red-500/20 dark:bg-bandana-red-300/25",
    dot: "bg-bandana-red-600 dark:bg-bandana-red-300",
  },
  inactive: {
    halo: "bg-smoke-500/18 dark:bg-smoke-200/20",
    dot: "bg-smoke-950 dark:bg-smoke-100",
  },
};

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  label: string;
  tone?: StatusTone;
}

/**
 * Shared publication / record status badge matching the blueprint lamp style:
 * circular tinted halo with a solid inner dot, followed by label text only.
 */
export function StatusBadge({
  label,
  tone,
  className,
  ...props
}: StatusBadgeProps) {
  const resolvedTone = tone ?? resolveStatusTone(label);
  const styles = TONE_STYLES[resolvedTone];

  return (
    <span
      data-slot="status-badge"
      data-lamp={resolvedTone}
      data-tone={resolvedTone}
      className={cn(
        "inline-flex items-center gap-2 text-sm font-normal text-foreground",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
          styles.halo,
        )}
      >
        <span className={cn("h-2.5 w-2.5 rounded-full", styles.dot)} />
      </span>
      <span>{label}</span>
    </span>
  );
}
