import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

function loadRootEnvForLocalPreview() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ADMIN_LOCAL_PREVIEW !== "1"
  ) {
    return;
  }
  const rootEnvPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(rootEnvPath)) return;
  const content = fs.readFileSync(rootEnvPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    if (!key || process.env[key] !== undefined) continue;
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadRootEnvForLocalPreview();

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, ".."),
  outputFileTracingIncludes: {
    "/component-library": ["../docs/APP-THEME-TOKEN-MAP.md"],
  },
  allowedDevOrigins: ["**.run.app", "127.0.0.1"],
  experimental: {
    externalDir: true,
    reactDebugChannel: false,
  },
  turbopack: {
    root: path.join(__dirname, ".."),
  },
};

export default nextConfig;
