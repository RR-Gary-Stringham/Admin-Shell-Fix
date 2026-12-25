"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ADMIN_PAGE_GROUPS,
  type AdminNavGroupDefinition,
  type AdminPage,
  type LocationScope,
} from "@/lib/navigation";
import { getNavIcon } from "@/lib/navigation-icons";
import { AdminPropertyProvider, useAdminLocation } from "@/lib/property-context";
import { useRateCardsFlag } from "@lib/use-booking-engine-options";
import { cn } from "@/lib/utils";
import { SmartImage } from "@components/globals/SmartImage";
import {
  Building,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Globe,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { useRef, useState } from "react";

export interface TenantOption {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
}

export interface PageShellProps {
  children: React.ReactNode;
  navGroups?: readonly AdminNavGroupDefinition[];
  userEmail?: string;
  userName?: string | null;
  userAvatarUrl?: string | null;
  isAdmin?: boolean;
  systemRole?: "system_admin" | "system_support" | null;
  initialPropertyId?: string;
  authorizedPropertyId?: string | null;
  properties?: readonly LocationScope[];
  tenants?: readonly TenantOption[];
  tenantId?: string;
  isSwitchingDelivered?: boolean;
  onPropertyChange?: (property: LocationScope) => void;
  onTenantChange?: (tenant: TenantOption) => void;
  className?: string;
}

const ORDERED_GROUP_IDS = [
  "the-collection",
  "stay",
  "commercial-engine",
  "eat-and-drink",
  "content-studio",
  "experiences",
  "signals",
  "controls",
] as const;

const SYSTEM_ADMIN_LINKS = [
  { href: "/tenants", label: "Tenants", icon: "Building2" },
  {
    href: "/system-access",
    label: "System Users & Access",
    icon: "Users",
  },
  { href: "/audit-log", label: "Audit Logs", icon: "History" },
  {
    href: "/component-library",
    label: "Component Library",
    icon: "LayoutGrid",
  },
] as const;

function sortGroupPages(groupId: string, pages: readonly AdminPage[]) {
  const order =
    groupId === "commercial-engine"
      ? ["rates", "targeting", "policies", "upgrades", "add-ons", "recovery"]
      : groupId === "content-studio"
        ? [
            "wordsmith",
            "design-layout",
            "messaging",
            "media",
            "icons",
            "social-feed",
          ]
        : groupId === "controls"
          ? ["users-access", "settings", "data-sync", "audit-log"]
          : [];

  if (!order.length) return [...pages];
  return [...pages].sort((a, b) => {
    const ai = order.indexOf(a.slug);
    const bi = order.indexOf(b.slug);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

function getInitials(value?: string | null): string {
  const cleaned = (value ?? "").trim();
  if (!cleaned) return "UC";
  const parts = cleaned.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getTenantInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || "UC";
}

function PageShellInner({
  children,
  navGroups = ADMIN_PAGE_GROUPS,
  userEmail,
  userName,
  userAvatarUrl,
  systemRole = null,
  tenants = [],
  tenantId,
  onTenantChange,
  className,
}: Omit<
  PageShellProps,
  | "initialPropertyId"
  | "authorizedPropertyId"
  | "properties"
  | "isSwitchingDelivered"
  | "onPropertyChange"
>) {
  const pathname = usePathname();
  const router = useRouter();
  const currentSlug = pathname ? pathname.replace(/^\//, "").split("/")[0] : "";
  const { rateCardsEnabled } = useRateCardsFlag();

  const {
    currentProperty,
    properties,
    setPropertyId,
    authorizedPropertyId,
    isSwitchingDelivered,
  } = useAdminLocation();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [expandedSubgroups, setExpandedSubgroups] = useState<
    Record<string, boolean>
  >({
    "design-layout-subgroup": false,
  });
  const [selectedTenantId, setSelectedTenantId] = useState<string | undefined>(
    tenantId ?? tenants[0]?.id,
  );
  const [isSigningOut, setIsSigningOut] = useState(false);

  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const activeTenant =
    tenants.find((t) => t.id === (selectedTenantId ?? tenantId)) ?? tenants[0];
  const tenantName = activeTenant?.name ?? "Urban Cowboy";
  const userLabel = userName || userEmail || "Admin User";

  const isFlagHiddenPage = (page: AdminPage) =>
    page.classification === "backend-only" ||
    (!rateCardsEnabled && page.featureFlag === "configurable-rate-cards");

  const toggleSubgroup = (subgroupId: string) => {
    setExpandedSubgroups((prev) => ({
      ...prev,
      [subgroupId]: !prev[subgroupId],
    }));
  };

  const orderedGroups = [
    ...ORDERED_GROUP_IDS.flatMap((id) =>
      navGroups.filter((group) => group.id === id),
    ),
    ...navGroups.filter(
      (group) =>
        !ORDERED_GROUP_IDS.includes(
          group.id as (typeof ORDERED_GROUP_IDS)[number],
        ) && group.id !== "system",
    ),
  ];

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  const closeMobile = () => {
    setIsMobileOpen(false);
  };

  const renderPageLink = (
    page: AdminPage,
    collapsed: boolean,
    isNested = false,
  ) => {
    const isActive =
      currentSlug === page.slug ||
      pathname === page.path ||
      pathname.startsWith(`${page.path}/`);
    const Icon = getNavIcon(page.iconName);

    return (
      <li key={page.slug}>
        <Link
          href={page.path}
          onClick={closeMobile}
          title={page.label}
          aria-label={page.label}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex min-h-9 items-center rounded-md text-[13px] font-(family-name:--ap-font-label) transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
            collapsed
              ? "justify-center px-2 py-2"
              : cn("px-2.5 py-1.5", isNested && "pl-6 text-[12.5px]"),
            isActive
              ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
              : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          )}
        >
          {collapsed && (
            <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
          )}
          {!collapsed && <span className="truncate">{page.label}</span>}
        </Link>
      </li>
    );
  };

  const renderGroup = (
    group: AdminNavGroupDefinition,
    idPrefix: "desktop" | "mobile",
    collapsed: boolean,
  ) => {
    const visiblePages = sortGroupPages(group.id, group.pages).filter(
      (page) =>
        !isFlagHiddenPage(page) &&
        !(
          group.id === "controls" &&
          page.slug === "audit-log" &&
          systemRole === "system_admin"
        ),
    );
    if (!visiblePages.length) return null;

    return (
      <div
        key={group.id}
        className={cn(collapsed ? "py-2 first:pt-1" : "pt-7 first:pt-2")}
      >
        {collapsed ? (
          <div
            className="mx-1 mb-2 border-t border-sidebar-border/25 first:hidden"
            aria-hidden="true"
          />
        ) : (
          <div className="px-2.5 pb-2 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground font-(family-name:--ap-font-subheading)">
            {group.title}
          </div>
        )}

        <ul className="space-y-0.5">
          {visiblePages.map((page) => {
            if (page.slug !== "design-layout") {
              return renderPageLink(page, collapsed);
            }

            const children =
              group.subgroups?.flatMap((subgroup) =>
                subgroup.pages.filter((child) => !isFlagHiddenPage(child)),
              ) ?? [];
            const subId = `${idPrefix}-design-layout-subgroup`;
            const isSubExpanded =
              !collapsed &&
              (Boolean(expandedSubgroups["design-layout-subgroup"]) ||
                children.some((child) => child.slug === currentSlug));
            const isActive = currentSlug === page.slug;

            if (collapsed) {
              return (
                <React.Fragment key={page.slug}>
                  {renderPageLink(page, true)}
                  {children.map((child) => renderPageLink(child, true, true))}
                </React.Fragment>
              );
            }

            return (
              <li key={page.slug}>
                <div className="flex items-center gap-0.5">
                  <Link
                    href={page.path}
                    onClick={closeMobile}
                    title={page.label}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[36px] min-w-0 flex-1 items-center rounded-md px-2.5 py-1.5 text-[13px] font-(family-name:--ap-font-label) transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                      isActive
                        ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
                        : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <span className="truncate">{page.label}</span>
                  </Link>
                  {children.length > 0 && (
                    <button
                      type="button"
                      aria-label="Toggle Design + Layout pages"
                      aria-controls={subId}
                      aria-expanded={isSubExpanded}
                      onClick={() => toggleSubgroup("design-layout-subgroup")}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    >
                      {isSubExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
                {isSubExpanded && children.length > 0 && (
                  <ul id={subId} className="mt-0.5 space-y-0.5">
                    {children.map((child) =>
                      renderPageLink(child, false, true),
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const renderSidebarContent = (
    idPrefix: "desktop" | "mobile",
    collapsed: boolean,
  ) => (
    <div className="flex h-full flex-col">
      {/* Brand / Tenant Header */}
      <div
        className={cn(
          "flex h-[72px] shrink-0 items-center border-b border-sidebar-border/20",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <Link
          href="/"
          onClick={closeMobile}
          title={tenantName}
          aria-label={`${tenantName} Admin home`}
          className="flex min-w-0 items-center text-sidebar-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {activeTenant?.logoUrl ? (
            <SmartImage
              src={activeTenant.logoUrl}
              alt={tenantName}
              className="h-7 w-auto max-w-36 object-contain"
            />
          ) : collapsed ? (
            <span className="font-mono text-xs font-semibold tracking-wider">
              {getTenantInitials(tenantName)}
            </span>
          ) : (
            <span className="truncate text-[17px] font-semibold tracking-tight">
              {tenantName}
            </span>
          )}
        </Link>

        {idPrefix === "mobile" && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close navigation"
            onClick={() => {
              closeMobile();
              mobileTriggerRef.current?.focus();
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Desktop Collapse Toggle */}
      {idPrefix === "desktop" && (
        <div
          className={cn(
            "flex shrink-0 pt-3 pb-1",
            collapsed ? "justify-center px-2" : "justify-end px-3",
          )}
        >
          <button
            type="button"
            id="sidebarToggle"
            aria-expanded={!collapsed}
            aria-controls="desktop-admin-navigation"
            aria-label={
              collapsed ? "Expand navigation" : "Collapse navigation"
            }
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md bg-transparent px-2.5 text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav
        id={`${idPrefix}-admin-navigation`}
        aria-label={`${idPrefix === "mobile" ? "Mobile" : "Desktop"} Admin navigation`}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          collapsed ? "px-2" : "px-3",
        )}
      >
        {orderedGroups.map((group) => renderGroup(group, idPrefix, collapsed))}

        {systemRole === "system_admin" && (
          <div className={cn(collapsed ? "py-2" : "pt-7")}>
            {collapsed ? (
              <div
                className="mx-1 mb-2 border-t border-sidebar-border/25"
                aria-hidden="true"
              />
            ) : (
              <div className="px-2.5 pb-2 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground font-(family-name:--ap-font-subheading)">
                System Administration
              </div>
            )}
            <ul className="space-y-0.5">
              {SYSTEM_ADMIN_LINKS.map((item) => {
                const Icon = getNavIcon(item.icon);
                const isActive =
                  pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={closeMobile}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-[36px] items-center rounded-md text-[13px] font-(family-name:--ap-font-label) transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        collapsed
                          ? "justify-center px-2 py-2"
                          : "px-2.5 py-1.5",
                        isActive
                          ? "bg-sidebar-primary font-medium text-sidebar-primary-foreground"
                          : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      )}
                    >
                      {collapsed && (
                        <Icon
                          className="h-4 w-4 shrink-0 opacity-80"
                          aria-hidden="true"
                        />
                      )}
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* Sign out Footer */}
      <div
        className={cn(
          "mt-auto shrink-0 border-t border-sidebar-border/20 py-3",
          collapsed ? "px-2" : "px-3",
        )}
      >
        <button
          type="button"
          title="Sign out"
          aria-label="Sign out"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className={cn(
            "flex min-h-[36px] w-full items-center rounded-md text-[13px] font-medium font-(family-name:--ap-font-label) text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-50",
            collapsed ? "justify-center px-2 py-2" : "px-2.5 py-1.5",
          )}
        >
          {collapsed && (
            <LogOut className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
          )}
          {!collapsed && (
            <span className="truncate">
              {isSigningOut ? "Signing out..." : "Sign out"}
            </span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "grid min-h-screen bg-background text-foreground transition-[grid-template-columns] duration-150",
        isCollapsed
          ? "lg:grid-cols-[72px_minmax(0,1fr)]"
          : "lg:grid-cols-[222px_minmax(0,1fr)]",
        "grid-cols-1",
        className,
      )}
    >
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => {
            closeMobile();
            mobileTriggerRef.current?.focus();
          }}
        />
      )}

      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border/25 bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:block",
          isCollapsed ? "w-[72px]" : "w-[222px]",
        )}
      >
        <div className="sticky top-0 h-screen">
          {renderSidebarContent("desktop", isCollapsed)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      <aside
        aria-label="Mobile navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-sidebar-border/25 bg-sidebar text-sidebar-foreground shadow-2xl transition-transform duration-200 lg:hidden",
          isMobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {renderSidebarContent("mobile", false)}
      </aside>

      {/* Right Column: Top Bar + Main Content */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm">
          {/* Left: Mobile Trigger + Tenant Dropdown */}
          <div className="flex items-center gap-2">
            <Button
              ref={mobileTriggerRef}
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation"
              onClick={() => setIsMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>

            {tenants.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button type="button" variant="outline" size="sm" />}
                >
                  <span className="truncate">{tenantName}</span>
                  <ChevronsUpDown className="h-3.5 w-3.5 opacity-60" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Tenant</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {tenants.map((tenant) => {
                      const selected = tenant.id === activeTenant?.id;
                      return (
                        <DropdownMenuItem
                          key={tenant.id}
                          onClick={() => {
                            setSelectedTenantId(tenant.id);
                            onTenantChange?.(tenant);
                          }}
                        >
                          <span className="flex-1 truncate">{tenant.name}</span>
                          {selected && <Check className="h-4 w-4 shrink-0" />}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* Right: Location Dropdown + User Avatar */}
          <div className="flex items-center gap-2.5">
            {properties.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={
                    !isSwitchingDelivered || Boolean(authorizedPropertyId)
                  }
                  render={<Button type="button" variant="outline" size="sm" />}
                >
                  {authorizedPropertyId ? (
                    <Lock className="h-3.5 w-3.5 opacity-60" />
                  ) : currentProperty?.isPortfolio ? (
                    <Globe className="h-3.5 w-3.5 opacity-60" />
                  ) : (
                    <Building className="h-3.5 w-3.5 opacity-60" />
                  )}
                  <span className="max-w-36 truncate">
                    {currentProperty?.name ?? "Select Location"}
                  </span>
                  <ChevronsUpDown className="h-3.5 w-3.5 opacity-60" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Locations</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {properties.map((property) => {
                      const selected = property.id === currentProperty?.id;
                      return (
                        <DropdownMenuItem
                          key={property.id}
                          onClick={() => setPropertyId(property.id)}
                        >
                          <span className="flex-1 truncate">
                            {property.name}
                          </span>
                          {selected && <Check className="h-4 w-4 shrink-0" />}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Avatar title={userLabel} className="h-8 w-8">
              {userAvatarUrl && (
                <AvatarImage src={userAvatarUrl} alt={userLabel} />
              )}
              <AvatarFallback className="text-xs">
                {getInitials(userName || userEmail)}
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Main Content Slot */}
        <main className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageShell({
  initialPropertyId,
  authorizedPropertyId,
  properties,
  tenantId,
  isAdmin,
  isSwitchingDelivered,
  onPropertyChange,
  ...rest
}: PageShellProps) {
  return (
    <AdminPropertyProvider
      initialPropertyId={initialPropertyId}
      authorizedPropertyId={authorizedPropertyId}
      properties={properties}
      tenantId={tenantId}
      canEdit={isAdmin}
      isSwitchingDelivered={isSwitchingDelivered}
      onPropertyChange={onPropertyChange}
    >
      <PageShellInner tenantId={tenantId} {...rest} />
    </AdminPropertyProvider>
  );
}
