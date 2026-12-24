export type InstagramMediaType = "post" | "reel" | "unknown";

export interface ClassifiedInstagramUrl {
  mediaType: InstagramMediaType;
  shortcode: string | null;
}

export function classifyInstagramUrl(rawUrl: string): ClassifiedInstagramUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { mediaType: "unknown", shortcode: null };
  try {
    const parsed = new URL(trimmed);
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments[0] === "reel" || segments[0] === "reels") {
      return { mediaType: "reel", shortcode: segments[1] ?? null };
    }
    if (segments[0] === "p") {
      return { mediaType: "post", shortcode: segments[1] ?? null };
    }
  } catch {
    // Ignore malformed URLs while typing
  }
  return { mediaType: "unknown", shortcode: null };
}
