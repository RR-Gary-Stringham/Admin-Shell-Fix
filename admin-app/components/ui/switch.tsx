"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@lib/utils.ts";

export interface SwitchProps
  extends Omit<SwitchPrimitive.Root.Props, "className"> {
  className?: string;
}

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-border/60 bg-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-checked:bg-primary",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block h-4 w-4 translate-x-1 rounded-full bg-primary shadow-xs transition-[transform,background-color] data-checked:translate-x-5.5 data-checked:bg-background"
      />
    </SwitchPrimitive.Root>
  );
}
