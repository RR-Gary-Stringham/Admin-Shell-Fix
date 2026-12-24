import { HomeLayout } from "@/components/layouts/HomeLayout";
import { getAdminSession, publicSession } from "@/lib/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function firstNameFromEmail(email?: string | null): string | null {
  if (!email) return null;
  const local = email.split("@")[0]?.trim() ?? "";
  if (
    !local ||
    local.includes("preview") ||
    local.toLowerCase() === "authenticated"
  ) {
    return null;
  }
  const token = local.split(/[._-]+/)[0] ?? "";
  if (!token || token.length < 2) return null;
  return token[0].toUpperCase() + token.slice(1).toLowerCase();
}

export default async function AdminHomePage() {
  const session = await getAdminSession();
  if (!session) redirect("/login?next=%2F");

  const viewer = publicSession(session);
  const firstName = firstNameFromEmail(viewer?.email);

  return (
    <HomeLayout
      firstName={firstName}
      systemRole={session.systemRole ?? null}
    />
  );
}
