import { readFile } from "node:fs/promises";
import path from "node:path";

export interface ThemeTokenMapTable {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface ThemeTokenMapSection {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets: readonly string[];
  readonly table: ThemeTokenMapTable | null;
}

export interface ThemeTokenMapDocument {
  readonly sourcePath: string;
  readonly title: string;
  readonly intro: readonly string[];
  readonly sections: readonly ThemeTokenMapSection[];
  readonly rawMarkdown: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitMarkdownTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isSeparatorRow(line: string): boolean {
  const cells = splitMarkdownTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function parseThemeTokenMapMarkdown(
  rawMarkdown: string,
  sourcePath = "docs/APP-THEME-TOKEN-MAP.md",
): ThemeTokenMapDocument {
  const lines = rawMarkdown.replace(/\r\n/g, "\n").split("\n");
  let title = "Application Theme Token Map";
  const intro: string[] = [];
  const sections: ThemeTokenMapSection[] = [];

  let currentHeading: string | null = null;
  let currentParagraphs: string[] = [];
  let currentBullets: string[] = [];
  let currentTable: ThemeTokenMapTable | null = null;

  const flushSection = () => {
    if (!currentHeading) return;
    sections.push({
      id: slugify(currentHeading),
      heading: currentHeading,
      paragraphs: currentParagraphs,
      bullets: currentBullets,
      table: currentTable,
    });
    currentHeading = null;
    currentParagraphs = [];
    currentBullets = [];
    currentTable = null;
  };

  let i = 0;
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    if (!paragraphBuf.length) return;
    const text = paragraphBuf.join(" ").trim();
    paragraphBuf = [];
    if (!text) return;
    if (currentHeading) {
      currentParagraphs.push(text);
    } else {
      intro.push(text);
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      i += 1;
      continue;
    }

    if (trimmed.startsWith("# ") && !currentHeading && intro.length === 0) {
      flushParagraph();
      title = trimmed.slice(2).trim();
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      flushParagraph();
      flushSection();
      currentHeading = trimmed.slice(3).trim();
      i += 1;
      continue;
    }

    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      lines[i + 1].trim().startsWith("|") &&
      isSeparatorRow(lines[i + 1])
    ) {
      flushParagraph();
      const headers = splitMarkdownTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitMarkdownTableRow(lines[i]));
        i += 1;
      }
      currentTable = { headers, rows };
      continue;
    }

    if (trimmed.startsWith("- ")) {
      flushParagraph();
      currentBullets.push(trimmed.slice(2).trim());
      i += 1;
      continue;
    }

    paragraphBuf.push(trimmed);
    i += 1;
  }

  flushParagraph();
  flushSection();

  return {
    sourcePath,
    title,
    intro,
    sections,
    rawMarkdown,
  };
}

export async function loadThemeTokenMap(): Promise<ThemeTokenMapDocument | null> {
  const candidates = [
    path.resolve(process.cwd(), "..", "docs", "APP-THEME-TOKEN-MAP.md"),
    path.resolve(process.cwd(), "docs", "APP-THEME-TOKEN-MAP.md"),
  ];

  for (const filePath of candidates) {
    try {
      const raw = await readFile(filePath, "utf8");
      return parseThemeTokenMapMarkdown(raw, "docs/APP-THEME-TOKEN-MAP.md");
    } catch {
      // Try next candidate path.
    }
  }

  return null;
}
