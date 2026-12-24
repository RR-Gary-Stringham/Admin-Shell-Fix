"use client";

import { Button } from "@/components/ui/button";
import { ADMIN_PAGE_GROUPS, type AdminPage } from "@/lib/navigation";
import { useRateCardsFlag } from "@lib/use-booking-engine-options";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface HomeLayoutProps {
  firstName?: string | null;
  systemRole?: "system_admin" | "system_support" | null;
  /** Optional secondary workspace directory below the 2x2 primary domain cards. */
  showDirectory?: boolean;
  className?: string;
}

const PRIMARY_DOMAINS = [
  {
    title: "The Collection",
    description: "Manage properties, locations and accommodation details.",
    links: [{ label: "Explore collection →", href: "/locations" }],
  },
  {
    title: "Stay",
    description: "Curate rooms, benefits and guest-facing content.",
    links: [{ label: "Manage stay →", href: "/rooms" }],
  },
  {
    title: "Commercial Engine",
    description: "Manage rates, offers, policies and booking configuration.",
    links: [{ label: "Explore commercial →", href: "/rates" }],
  },
  {
    title: "Signals",
    description:
      "Understand commercial performance and guest behavior through actionable insights.",
    links: [
      { label: "Performance Insights →", href: "/analytics" },
      { label: "Guest Behavior →", href: "/guest-behavior" },
    ],
  },
] as const;

export function HomeLayout({
  firstName,
  systemRole = null,
  showDirectory = true,
  className,
}: HomeLayoutProps) {
  const { rateCardsEnabled } = useRateCardsFlag();

  const isHiddenPage = (page: AdminPage) => {
    if (page.classification === "backend-only") return true;
    if (!rateCardsEnabled && page.featureFlag === "configurable-rate-cards") {
      return true;
    }
    return false;
  };

  const visibleGroups = ADMIN_PAGE_GROUPS.filter(
    (group) => group.id !== "system" || Boolean(systemRole),
  );

  return (
    <main
      className={cn(
        "mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16",
        className,
      )}
    >
      {/* 1. Hero Header Container */}
      <section
        aria-label="Welcome"
        className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center"
      >
        <h1 className="text-[clamp(2rem,4.5vw,3.25rem)] font-semibold leading-[1.08] tracking-tight text-foreground">
          {firstName ? `Welcome back, ${firstName}.` : "Welcome back."}
        </h1>
        <p className="max-w-[60ch] text-[17px] leading-relaxed text-muted-foreground">
          Manage your collection, curate the guest experience and optimize your
          commercial strategy.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button
            render={<Link href="/locations" />}
            nativeButton={false}
            variant="default"
            size="lg"
          >
            Manage collection
          </Button>
          <Button
            render={<Link href="/settings" />}
            nativeButton={false}
            variant="outline"
            size="lg"
          >
            Booking settings
          </Button>
        </div>
      </section>

      {/* 2. Primary Domain Cards (2x2 Grid) */}
      <section aria-label="Primary workspace domains">
        <div className="grid grid-cols-1 gap-6 text-left md:grid-cols-2">
          {PRIMARY_DOMAINS.map((domain) => (
            <article
              key={domain.title}
              className="flex flex-col justify-between gap-5 rounded-xl border border-border/30 bg-card p-8 sm:p-9"
            >
              <div className="space-y-2.5">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {domain.title}
                </h2>
                <p className="text-[15px] leading-relaxed text-muted-foreground">
                  {domain.description}
                </p>
              </div>
              <div className="flex flex-col items-start gap-2">
                {domain.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="inline-flex items-center text-sm font-semibold text-foreground transition-opacity hover:underline hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Workspace Directory (Secondary) */}
      {showDirectory ? (
        <section
          aria-labelledby="all-sections-heading"
          className="pt-4 text-left"
        >
          <div className="mb-4 border-b border-border/20 pb-2">
            <h2
              id="all-sections-heading"
              className="text-sm font-semibold text-foreground"
            >
              All workspace sections
            </h2>
          </div>

          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {visibleGroups.map((group) => {
              const pages = group.pages.filter((page) => !isHiddenPage(page));
              const subgroups = (group.subgroups ?? [])
                .map((subgroup) => ({
                  ...subgroup,
                  pages: subgroup.pages.filter((page) => !isHiddenPage(page)),
                }))
                .filter((subgroup) => subgroup.pages.length > 0);
              const allPages = [...pages, ...subgroups.flatMap((s) => s.pages)];

              if (allPages.length === 0) return null;

              return (
                <div key={group.id} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                      {group.title}
                    </h3>
                    <span className="text-xs tabular-nums text-muted-foreground/70">
                      {allPages.length}
                    </span>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {pages.map((page) => (
                      <li key={page.slug}>
                        <Link
                          href={page.path}
                          className="text-foreground/85 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {page.label}
                        </Link>
                      </li>
                    ))}
                    {subgroups.flatMap((subgroup) =>
                      subgroup.pages.map((page) => (
                        <li key={page.slug}>
                          <Link
                            href={page.path}
                            className="pl-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {page.label}
                          </Link>
                        </li>
                      )),
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}
