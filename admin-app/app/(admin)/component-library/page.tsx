
import { ThemeLayout } from "@components/layouts/ThemeLayout.tsx";
import { redirect } from "next/navigation";
import { getAdminSession } from "@lib/session.ts";
import { loadThemeTokenMap } from "@lib/theme-token-map.ts";

export const dynamic = "force-dynamic";

export default async function ThemeLayoutPage() {
  const session = await getAdminSession();
  if (session?.systemRole !== "system_admin") redirect("/");

  const tokenMap = await loadThemeTokenMap();

  return (
    <ThemeLayout tokenMap={tokenMap} />
  );
}
