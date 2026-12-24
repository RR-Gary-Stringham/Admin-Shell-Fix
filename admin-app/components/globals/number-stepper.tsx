"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@lib/utils.ts";
import { Button } from "@components/ui/button.tsx";

export interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Pad integer output with leading zeros (e.g. 2 → "01"). Defaults to 2. */
  padLength?: number;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}

/**
 * Shared accessible Number Stepper composite built from Button primitives.
 * Uses circular increment/decrement controls, leading-zero tabular readout,
 * and independent hover feedback.
 */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  padLength = 2,
  disabled = false,
  id,
  "aria-label": ariaLabel = "Number stepper",
  "aria-labelledby": ariaLabelledBy,
  className,
}: NumberStepperProps) {
  const canDecrement = !disabled && value - step >= min;
  const canIncrement = !disabled && (max === undefined || value + step <= max);

  const formattedValue =
    padLength > 0 && Number.isInteger(value) && value >= 0
      ? String(value).padStart(padLength, "0")
      : String(value);

  return (
    <fieldset
      id={id}
      data-slot="number-stepper"
      aria-label={ariaLabelledBy ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        "m-0 border-0 p-0 inline-flex h-10 w-max items-center justify-center gap-3",
        className,
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={!canDecrement}
        onClick={() => onChange(Math.max(min, value - step))}
        aria-label="Decrease value"
        className="h-9 w-9 rounded-full"
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </Button>
      <output
        aria-live="polite"
        className="min-w-8 text-center font-(family-name:--ap-font-number) text-base font-semibold tabular-nums text-foreground"
      >
        {formattedValue}
      </output>
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={!canIncrement}
        onClick={() => {
          const next = value + step;
          onChange(max !== undefined ? Math.min(max, next) : next);
        }}
        aria-label="Increase value"
        className="h-9 w-9 rounded-full"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </Button>
    </fieldset>
  );
}
