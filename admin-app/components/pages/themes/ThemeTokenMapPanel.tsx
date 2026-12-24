"use client";

import { Button } from "@components/ui/button";
import { ButtonGroup, ButtonGroupItem } from "@components/ui/button-group.tsx";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@components/ui/card.tsx";
import { Input } from "@components/ui/input.tsx";
import { StatusBadge } from "@components/globals/status-badge.tsx";
import { InfoTooltip } from "@components/ui/tooltip.tsx";
import { Check, Copy, Search } from "lucide-react";
import React, { useMemo, useState, useSyncExternalStore } from "react";
import type { ThemeTokenMapDocument } from "@lib/theme-token-map.ts";

export interface ThemeTokenMapPanelProps {
  doc?: ThemeTokenMapDocument | null;
}

type LiveFilter = "all" | "active" | "unset";

function extractCssVarName(cell: string): string | null {
  const match = /`(--[a-z0-9-]+)`/i.exec(cell.trim());
  return match ? match[1] : null;
}

/**
 * Safely renders inline markdown (`code` spans and **bold** text) as React nodes.
 */
function renderInlineMarkdown(text: string): React.ReactNode {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  let offset = 0;
  return tokens.map((part) => {
    const key = `${offset}:${part}`;
    offset += part.length;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded-sm bg-muted/60 px-1 py-0.5 font-mono text-[12px] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export function ThemeTokenMapPanel({ doc }: ThemeTokenMapPanelProps) {
  const [query, setQuery] = useState("");
  const [liveFilter, setLiveFilter] = useState<LiveFilter>("all");
  const [copied, setCopied] = useState(false);

  const allVarNames = useMemo(() => {
    if (!doc) return [];
    const names = new Set<string>();
    for (const section of doc.sections) {
      if (!section.table) continue;
      for (const row of section.table.rows) {
        for (const cell of row) {
          const matches = cell.matchAll(/`(--[a-z0-9-]+)`/gi);
          for (const match of matches) {
            names.add(match[1]);
          }
        }
      }
    }
    return [...names];
  }, [doc]);

  const liveValuesJson = useSyncExternalStore(
    () => () => {},
    () => {
      if (!allVarNames.length) return "{}";
      const style = getComputedStyle(document.documentElement);
      const snapshot: Record<string, string> = {};
      for (const name of allVarNames) {
        snapshot[name] = style.getPropertyValue(name).trim();
      }
      return JSON.stringify(snapshot);
    },
    () => "{}",
  );
  const liveValues = useMemo(
    () => JSON.parse(liveValuesJson) as Record<string, string>,
    [liveValuesJson],
  );

  async function handleCopyMarkdown() {
    if (!doc?.rawMarkdown) return;
    try {
      await navigator.clipboard.writeText(doc.rawMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API can fail in restricted iframe contexts.
    }
  }

  if (!doc) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>Application Theme Token Map</CardTitle>
            <InfoTooltip
              label="Application Theme Token Map"
              content="Mirrors docs/APP-THEME-TOKEN-MAP.md from the repository."
            />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Could not load{" "}
            <code className="font-mono text-xs">
              docs/APP-THEME-TOKEN-MAP.md
            </code>
            . Confirm the file exists in the repository{" "}
            <code className="font-mono text-xs">docs/</code> folder.
          </p>
        </CardContent>
      </Card>
    );
  }

  const normalizedQuery = query.trim().toLowerCase();

  const applicationSection = doc.sections.find(
    (section) => section.id === "current-blueprint-application-tokens",
  );
  const appStats = (() => {
    const rows = applicationSection?.table?.rows ?? [];
    let setCount = 0;
    for (const row of rows) {
      const varName = extractCssVarName(row[0] ?? "");
      if (varName && liveValues[varName]) setCount += 1;
    }
    return { total: rows.length, setCount, unsetCount: rows.length - setCount };
  })();

  return (
    <div className="grid gap-6">
      {/* Header & Controls */}
      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1.5">
            <CardTitle>{doc.title}</CardTitle>
            <InfoTooltip
              label={doc.title}
              content="This document inventories the application-specific --ap-* CSS custom properties found in the admin portal and records how they connect to the editable theme variables."
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyMarkdown}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Markdown</span>
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-col gap-3 pt-1 md:flex-row md:items-center md:justify-between">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter tokens, mappings, or purpose..."
                aria-label="Filter theme tokens"
                className="pl-9"
              />
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <ButtonGroup aria-label="Filter application tokens by live CSS status">
                <ButtonGroupItem
                  active={liveFilter === "all"}
                  onClick={() => setLiveFilter("all")}
                >
                  All ({appStats.total})
                </ButtonGroupItem>
                <ButtonGroupItem
                  active={liveFilter === "active"}
                  onClick={() => setLiveFilter("active")}
                >
                  Set in app ({appStats.setCount})
                </ButtonGroupItem>
                <ButtonGroupItem
                  active={liveFilter === "unset"}
                  onClick={() => setLiveFilter("unset")}
                >
                  Unset ({appStats.unsetCount})
                </ButtonGroupItem>
              </ButtonGroup>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sections mirrored from docs/APP-THEME-TOKEN-MAP.md */}
      {doc.sections
        .filter(
          (section) =>
            section.id !== "notes-for-implementation-handoff" &&
            section.id !== "legacy-migration-only-tokens",
        )
        .map((section) => {
          const isAppTokenTable =
            section.id === "current-blueprint-application-tokens";
          const isSemanticSource =
            section.id === "semantic-color-source-tokens";
          const showLiveColumn = isAppTokenTable || isSemanticSource;

          const filteredRows = (section.table?.rows ?? []).filter((row) => {
            if (normalizedQuery) {
              const haystack = row.join(" ").toLowerCase();
              if (!haystack.includes(normalizedQuery)) return false;
            }
            if (isAppTokenTable && liveFilter !== "all") {
              const varName = extractCssVarName(row[0] ?? "");
              const isSet = Boolean(varName && liveValues[varName]);
              if (liveFilter === "active" && !isSet) return false;
              if (liveFilter === "unset" && isSet) return false;
            }
            return true;
          });

          const tableContent = section.table ? (
            <div className="overflow-x-auto rounded-(--ap-card-radius) border border-border">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    {section.table.headers.map((header) => (
                      <th key={header} className="px-4 py-3">
                        {header}
                      </th>
                    ))}
                    {showLiveColumn && (
                      <th className="px-4 py-3">Live value</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={
                          section.table.headers.length +
                          (showLiveColumn ? 1 : 0)
                        }
                        className="px-4 py-6 text-center text-sm text-muted-foreground"
                      >
                        No tokens match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, _rowIdx) => {
                      const firstVar = extractCssVarName(row[0] ?? "");
                      const liveVal = firstVar ? liveValues[firstVar] : "";
                      const isColorValue =
                        Boolean(liveVal) &&
                        /^(oklch|hsl|rgb|#|color-mix)/i.test(liveVal);

                      return (
                        <tr
                          key={`${section.id}-${row[0] ?? "row"}-${firstVar ?? ""}`}
                          className="border-b border-border/60 transition-colors last:border-b-0 hover:bg-foreground/[0.04]"
                        >
                          {row.map((cell, cellIdx) => (
                            <td
                              key={`${section.table?.headers[cellIdx] ?? "col"}-${cell}`}
                              className={
                                cellIdx === 0
                                  ? "px-4 py-3 align-top font-mono text-xs text-foreground"
                                  : cellIdx === 1 && !isSemanticSource
                                    ? "px-4 py-3 align-top text-xs text-foreground"
                                    : "px-4 py-3 align-top text-sm text-muted-foreground"
                              }
                            >
                              {renderInlineMarkdown(cell)}
                            </td>
                          ))}
                          {showLiveColumn && (
                            <td className="px-4 py-3 align-top">
                              {liveVal ? (
                                <div className="flex items-center gap-2">
                                  {isColorValue && (
                                    <span
                                      className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-border/60"
                                      style={{ backgroundColor: liveVal }}
                                      aria-hidden="true"
                                    />
                                  )}
                                  <code
                                    className="max-w-[200px] truncate font-mono text-[11px] text-foreground"
                                    title={liveVal}
                                  >
                                    {liveVal}
                                  </code>
                                </div>
                              ) : (
                                <StatusBadge label="Unset" tone="inactive" />
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : null;

          return (
            <Card key={section.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <CardTitle>{section.heading}</CardTitle>
                    {section.table && (
                      <InfoTooltip
                        label={section.heading}
                        content={`${filteredRows.length} of ${section.table.rows.length} documented rows shown from ${doc.sourcePath}.`}
                      />
                    )}
                  </div>
                  {section.table && (
                    <span className="font-mono text-xs text-muted-foreground">
                      {filteredRows.length} / {section.table.rows.length}
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="grid gap-4">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={`${section.id}-p-${paragraph.slice(0, 40)}`}
                    className="w-full text-sm leading-relaxed text-muted-foreground"
                  >
                    {renderInlineMarkdown(paragraph)}
                  </p>
                ))}

                {section.bullets.length > 0 && (
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                    {section.bullets.map((item) => (
                      <li key={`${section.id}-bullet-${item.slice(0, 40)}`}>
                        {renderInlineMarkdown(item)}
                      </li>
                    ))}
                  </ul>
                )}

                {tableContent}
              </CardContent>
            </Card>
          );
        })}

      {/* Raw Markdown source */}
      <Card>
        <CardContent className="pt-(--ap-card-padding,1.5rem)">
          <details className="rounded-(--ap-card-radius) border border-dashed border-border p-4">
            <summary className="cursor-pointer text-sm font-medium text-foreground">
              View raw source ({doc.sourcePath})
            </summary>
            <pre className="mt-3 max-h-96 overflow-auto rounded-sm bg-muted/40 p-3 font-mono text-xs text-foreground">
              {doc.rawMarkdown}
            </pre>
          </details>
        </CardContent>
      </Card>
    </div>
  );
}
