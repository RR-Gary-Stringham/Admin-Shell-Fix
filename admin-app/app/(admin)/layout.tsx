import { PageShell } from "@components/layouts/PageShell.tsx";
import {
  can,
  getAdminPropertyOptions,
  getAdminSession,
  getAdminTenants,
  getAdminUserProfile,
  publicSession,
} from "@lib/session.ts";

export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";

/**
 * Every route in this group is protected by a verified Access session. UI
 * hiding is not authorization: capability checks are repeated at the API
 * boundary in W1.4. Booking Studio enablement is unrelated to this guard.
 */
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getAdminSession();
  if (!session) redirect("/login?next=%2F");
  const viewer = publicSession(session);

  const [properties, tenants, userProfile] = await Promise.all([
    getAdminPropertyOptions(session),
    getAdminTenants(session),
    getAdminUserProfile(session),
  ]);
  if (!properties.length)
    return (
      <main>
        <h1>Property access unavailable</h1>
        <p>No verified property scope is available for this session.</p>
      </main>
    );
  const authorizedPropertyId =
    properties.length === 1 ? properties[0].id : null;
  const isSwitchingDelivered = properties.length > 1;

  return (
    <PageShell
      userEmail={userProfile.email || viewer?.email}
      userName={userProfile.displayName}
      userAvatarUrl={userProfile.avatarUrl}
      isAdmin={can(session, "settings")}
      systemRole={session.systemRole ?? null}
      isSwitchingDelivered={isSwitchingDelivered}
      authorizedPropertyId={authorizedPropertyId}
      properties={properties}
      tenants={tenants}
      tenantId={session.tenantId}
      initialPropertyId={properties[0].id}
    >
      {children}
    </PageShell>
  );
}
