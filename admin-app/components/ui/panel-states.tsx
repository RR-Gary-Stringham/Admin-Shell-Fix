"use client";

import React from "react";

export function LoadingPanel({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground"
    >
      {label}
    </div>
  );
}

export function ErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive"
    >
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-destructive/40 bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyPanel({
  message = "No records found.",
}: {
  message?: string;
}) {
  return (
    <div
      role="status"
      className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center text-sm text-muted-foreground"
    >
      {message}
    </div>
  );
}
