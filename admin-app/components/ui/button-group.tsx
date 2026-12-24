"use client";

import * as React from "react";
import { cn } from "@lib/utils.ts";

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  "aria-label"?: string;
}

/**
 * Connected segmented button group container built with semantic Tailwind v4 tokens.
 * Child ButtonGroupItem elements share single borders with no double seams.
 */
export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  ({ className, role = "group", ...props }, ref) => (
    <div
      ref={ref}
      role={role}
      data-slot="button-group"
      className={cn(
        "inline-flex w-max items-center divide-x divide-border overflow-hidden rounded-(--ap-button-radius) border border-border bg-transparent",
        className,
      )}
      {...props}
    />
  ),
);
ButtonGroup.displayName = "ButtonGroup";

export interface ButtonGroupItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const ButtonGroupItem = React.forwardRef<
  HTMLButtonElement,
  ButtonGroupItemProps
>(({ className, active = false, type = "button", ...props }, ref) => (
  <button
    ref={ref}
    type={type}
    data-slot="button-group-item"
    data-state={active ? "active" : "inactive"}
    aria-pressed={active}
    className={cn(
      "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3.5 text-sm font-(family-name:--ap-font-button) transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 select-none",
      active
        ? "bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
        : "bg-transparent font-normal text-foreground hover:bg-accent hover:text-accent-foreground",
      className,
    )}
    {...props}
  />
));
ButtonGroupItem.displayName = "ButtonGroupItem";
