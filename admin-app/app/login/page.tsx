import { Button } from "@components/ui/button";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sign in required" };

function safeNextPath(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw?.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-4">
      <h1 className="text-2xl font-semibold">Admin sign-in required</h1>
      <p className="text-sm text-muted-foreground">
        This application is protected by Cloudflare Access. Your session,
        multi-factor authentication and logout are handled there; this app only
        verifies the Access assertion on the server. If you have an active
        Access session, continue to the admin portal. Otherwise your Access
        policy will prompt you to sign in.
      </p>
      <div>
        <Button
          render={<Link href={nextPath} />}
          nativeButton={false}
          size="sm"
        >
          Continue to admin portal
        </Button>
      </div>
    </main>
  );
}
