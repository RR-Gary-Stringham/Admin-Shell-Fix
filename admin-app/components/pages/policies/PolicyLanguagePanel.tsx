"use client";

import type { AdminApi } from "@lib/api.ts";
import { Button } from "@components/ui/button";
import { Input } from "@components/ui/input.tsx";
import { useEffect, useState } from "react";
import { useAdminLocation } from "@lib/property-context.tsx";

interface PolicyCopyFieldSpec {
  readonly key: string;
  readonly label: "Title" | "Subtitle";
  readonly defaultText: string;
}

interface PolicyCopyCardSpec {
  readonly id: string;
  readonly title: string;
  readonly fields: readonly [PolicyCopyFieldSpec, PolicyCopyFieldSpec];
}

const TIMELINE_CARDS: readonly PolicyCopyCardSpec[] = [
  {
    id: "deposit-due-booking",
    title: "Deposit - Due at Time of Booking",
    fields: [
      {
        key: "policy_language.at_time_of_booking",
        label: "Title",
        defaultText: "Due today",
      },
      {
        key: "policy_language.at_time_of_booking_subtitle",
        label: "Subtitle",
        defaultText: "Amount charged once confirmed",
      },
    ],
  },
  {
    id: "deposit-next-due",
    title: "Deposit - Next Due Date",
    fields: [
      {
        key: "policy_language.next_due_date",
        label: "Title",
        defaultText: "Final payment",
      },
      {
        key: "policy_language.next_due_date_subtitle",
        label: "Subtitle",
        defaultText: "Remaining amount due",
      },
    ],
  },
];

const MILESTONE_CARDS: readonly PolicyCopyCardSpec[] = [
  {
    id: "milestone-refundable",
    title: "Milestone 1 - Refundable",
    fields: [
      {
        key: "policy_language.refundable_language",
        label: "Title",
        defaultText: "Full refund",
      },
      {
        key: "policy_language.refundable_language_subtitle",
        label: "Subtitle",
        defaultText: "Cancel and get your deposit back",
      },
    ],
  },
  {
    id: "milestone-partial",
    title: "Milestone 2 - Partially Refundable",
    fields: [
      {
        key: "policy_language.partially_refundable_language",
        label: "Title",
        defaultText: "Deposit kept",
      },
      {
        key: "policy_language.partially_refundable_language_subtitle",
        label: "Subtitle",
        defaultText: "Cancellation fee applies",
      },
    ],
  },
  {
    id: "milestone-non-refundable",
    title: "Milestone 3 - Non-Refundable",
    fields: [
      {
        key: "policy_language.non_refundable_language",
        label: "Title",
        defaultText: "Nothing back",
      },
      {
        key: "policy_language.non_refundable_language_subtitle",
        label: "Subtitle",
        defaultText: "Stay is fully paid and locked",
      },
    ],
  },
];

const ALL_CARDS = [...TIMELINE_CARDS, ...MILESTONE_CARDS];

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function buildDefaultMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const card of ALL_CARDS) {
    for (const field of card.fields) {
      map[field.key] = field.defaultText;
    }
  }
  return map;
}

interface WordsmithEntry {
  id: string;
  key?: string;
  copy_key?: string;
  value?: string;
  custom_text?: string | null;
  default_text?: string | null;
}

export function PolicyLanguagePanel({ api }: { api: AdminApi }) {
  const { canEdit = true, currentProperty } = useAdminLocation();
  const [values, setValues] = useState<Record<string, string>>(buildDefaultMap);
  const [defaults, setDefaults] =
    useState<Record<string, string>>(buildDefaultMap);
  const [cardStatus, setCardStatus] = useState<Record<string, string>>({});
  const [savingCard, setSavingCard] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const payload = await api.get<
          { items?: WordsmithEntry[] } | WordsmithEntry[]
        >("/api/admin/wordsmith");
        const items = Array.isArray(payload) ? payload : (payload?.items ?? []);
        const nextDefaults = buildDefaultMap();
        const nextValues = buildDefaultMap();

        for (const entry of items) {
          const key = entry.copy_key ?? entry.key ?? "";
          if (!key || !(key in nextValues)) continue;
          if (
            typeof entry.default_text === "string" &&
            entry.default_text.trim()
          ) {
            nextDefaults[key] = entry.default_text;
          }
          const resolved =
            entry.custom_text ?? entry.value ?? entry.default_text;
          if (typeof resolved === "string") {
            nextValues[key] = resolved;
          }
        }

        if (!cancelled) {
          setDefaults(nextDefaults);
          setValues(nextValues);
        }
      } catch {
        // Keep default wireframe copy visible if wordsmith endpoint is unavailable
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api]);

  const persistCard = async (card: PolicyCopyCardSpec, useDefault: boolean) => {
    setSavingCard(card.id);
    setCardStatus((prev) => ({ ...prev, [card.id]: "" }));

    const nextEntries = card.fields.map((field) => ({
      key: field.key,
      value: useDefault
        ? (defaults[field.key] ?? field.defaultText)
        : (values[field.key] ?? ""),
      reset: useDefault,
    }));

    if (useDefault) {
      setValues((prev) => {
        const updated = { ...prev };
        for (const entry of nextEntries) updated[entry.key] = entry.value;
        return updated;
      });
    }

    try {
      await api.patch("/api/admin/wordsmith", {
        scope: currentProperty.isPortfolio ? "tenant" : "property",
        locationId: currentProperty.isPortfolio ? null : currentProperty.id,
        entries: nextEntries,
      });
      setCardStatus((prev) => ({
        ...prev,
        [card.id]: useDefault
          ? "Default policy language restored."
          : "Policy saved.",
      }));
    } catch {
      setCardStatus((prev) => ({
        ...prev,
        [card.id]: useDefault
          ? "Default language restored locally."
          : "Unable to save policy.",
      }));
    } finally {
      setSavingCard(null);
    }
  };

  const renderCard = (card: PolicyCopyCardSpec) => {
    const status = cardStatus[card.id];
    const isBusy = savingCard === card.id || loading;

    return (
      <section
        key={card.id}
        className="flex flex-col rounded-(--ap-card-radius,var(--radius)) border-[length:var(--ap-card-border-width,1px)] border-border/30 bg-card p-(--ap-card-padding,1.5rem)"
      >
        <h3 className="mb-5 text-base font-semibold tracking-tight text-foreground">
          {card.title}
        </h3>

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
          {card.fields.map((field) => {
            const val = values[field.key] ?? "";
            const words = countWords(val);
            const inputId = `pl-${field.key}`;
            const countId = `pl-count-${field.key}`;

            return (
              <div key={field.key} className="flex flex-col gap-2">
                <label
                  htmlFor={inputId}
                  className="text-xs font-medium text-foreground"
                >
                  {field.label}
                </label>
                <Input
                  id={inputId}
                  type="text"
                  maxLength={120}
                  value={val}
                  disabled={!canEdit || isBusy}
                  aria-describedby={countId}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setValues((prev) => ({ ...prev, [field.key]: nextVal }));
                    if (cardStatus[card.id]) {
                      setCardStatus((prev) => ({ ...prev, [card.id]: "" }));
                    }
                  }}
                  className="min-h-[42px] w-full"
                />
                <div
                  id={countId}
                  className="min-h-4 text-right text-xs tabular-nums text-muted-foreground"
                >
                  {words} {words === 1 ? "word" : "words"}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/20 pt-4">
          <p role="status" className="text-xs text-muted-foreground">
            {status || ""}
          </p>
          <div className="flex shrink-0 items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="default"
              disabled={!canEdit || isBusy}
              onClick={() => void persistCard(card, true)}
            >
              Use Default
            </Button>
            <Button
              type="button"
              variant="default"
              size="default"
              disabled={!canEdit || isBusy}
              onClick={() => void persistCard(card, false)}
            >
              Save Policy
            </Button>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Policy Timeline — Deposit Schedule */}
      <section aria-labelledby="policy-timeline-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="policy-timeline-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Policy Timeline
          </h2>
          <p className="text-sm text-muted-foreground">
            Guest-facing deposit schedule copy shown during checkout and
            confirmation.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6">
          {TIMELINE_CARDS.map(renderCard)}
        </div>
      </section>

      {/* Milestones — Cancellation Windows */}
      <section
        aria-labelledby="policy-milestones-heading"
        className="space-y-4"
      >
        <div className="space-y-1">
          <h2
            id="policy-milestones-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Milestones
          </h2>
          <p className="text-sm text-muted-foreground">
            Cancellation milestone labels and explanations displayed across the
            policy timeline.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6">
          {MILESTONE_CARDS.map(renderCard)}
        </div>
      </section>
    </div>
  );
}
