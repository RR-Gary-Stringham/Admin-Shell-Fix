import { cn } from "@lib/utils.ts";
import type * as React from "react";

function NativeSelect({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        "h-(--ap-input-height,var(--ap-control-height,2.25rem)) w-full min-w-0 rounded-(--ap-input-radius,var(--radius)) border-(length:--ap-input-border-width,1px) border-border/60 bg-background px-(--ap-input-padding,0.75rem) py-(--ap-control-py,0.25rem) text-base text-foreground shadow-xs transition-[color,box-shadow] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
    />
  );
}

export { NativeSelect };
