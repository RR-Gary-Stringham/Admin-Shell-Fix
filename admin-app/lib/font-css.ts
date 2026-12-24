export function normalizeCssFontFamilyStack(stack: string): string {
  return stack
    .replace(/;/g, "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export function primaryCssFontFamily(stack: string): string {
  const first =
    normalizeCssFontFamilyStack(stack).split(",")[0]?.trim() ?? "sans-serif";
  if (!first) return "sans-serif";
  if (/^["'].*["']$/.test(first) || !/\s/.test(first)) return first;
  return `"${first.replace(/"/g, '\\"')}"`;
}

export function cssFontFamilyWithFallback(
  primary: string,
  fallback: string,
): string {
  const p = primaryCssFontFamily(primary);
  const f = normalizeCssFontFamilyStack(fallback);
  if (!f) return p;
  return `${p}, ${f}`;
}
