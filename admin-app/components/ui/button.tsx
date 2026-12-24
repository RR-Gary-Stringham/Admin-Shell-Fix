import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import type * as React from "react";
import { cn } from "@lib/utils.ts";

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-(--ap-button-radius) text-sm font-medium transition-colors [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='h-']):not([class*='w-'])]:size-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary no-underline hover:text-primary/70",
      },
      size: {
        default:
          "h-(--ap-button-height,var(--ap-control-height,2.25rem)) px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        icon: "h-(--ap-button-height,var(--ap-control-height,2.25rem)) w-(--ap-button-height,var(--ap-control-height,2.25rem))",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonThemePreview {
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  fontFamily: string;
}

export interface ButtonProps
  extends Omit<ButtonPrimitive.Props, "className" | "style">,
    VariantProps<typeof buttonVariants> {
  className?: string;
  style?: React.CSSProperties;
  /** Shows an inline spinner, marks the button busy, and prevents repeat interaction. */
  loading?: boolean;
  /** Dynamic appearance for non-interactive, theme-specific rate-card previews. */
  themePreview?: ButtonThemePreview;
}

export function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  themePreview,
  style,
  children,
  ...props
}: ButtonProps) {
  const appearanceStyle: React.CSSProperties | undefined = themePreview
    ? {
        ...style,
        backgroundColor: themePreview.backgroundColor,
        color: themePreview.textColor,
        borderColor: themePreview.borderColor,
        fontFamily: themePreview.fontFamily,
      }
    : style;

  return (
    <ButtonPrimitive
      data-slot="button"
      aria-busy={loading ? "true" : props["aria-busy"]}
      disabled={Boolean(disabled || loading)}
      className={cn(buttonVariants({ variant, size, className }))}
      style={appearanceStyle}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </ButtonPrimitive>
  );
}
