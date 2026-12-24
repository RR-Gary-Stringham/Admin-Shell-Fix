export type SyncHealthState = "healthy" | "stale" | "unreconciled" | "failed";

export const STABLE_MEWS_REFERENCE_TYPES = [
  "hotel",
  "room_category",
  "product",
  "rate_group",
  "age_category",
] as const;

export type MewsReferenceType = (typeof STABLE_MEWS_REFERENCE_TYPES)[number];

export interface AuditLogEntryDto {
  id: string;
  tenantId?: string;
  actorUserId?: string | null;
  actor?: string | null;
  actorEmail: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  targetLabel?: string | null;
  targetExists: boolean;
  locationId: string | null;
  locationName?: string | null;
  createdAt: string;
  metadata: Record<string, unknown>;
  metadataRedacted: boolean;
  redactedKeys: string[];
}

export interface AuditLogPageResponse {
  tenantId: string;
  scope: "portfolio" | "property";
  items: AuditLogEntryDto[];
  nextCursor: string | null;
  filters: {
    actions: string[];
    targetTypes: string[];
  };
}

export interface MewsReferenceSyncItemDto {
  id: string;
  referenceType: string;
  referenceId: string;
  referenceName: string | null;
  locationId: string | null;
  locationName?: string | null;
  linkedEntity: {
    table: string;
    id: string;
    name: string | null;
  } | null;
  healthState: SyncHealthState;
  staleReasons: string[];
  syncedAt: string | null;
  reconciledAt: string | null;
  ageHours: number | null;
  lastSyncedAt: string | null;
  lastErrorCode?: string | null;
  lastErrorMessage?: string | null;
}

export interface MewsMappingDto {
  id: string;
  type: string;
  internalId: string;
  internalName: string | null;
  mewsId: string;
  mewsName: string | null;
  mappingStatus: string;
  referenceType?: string;
  mewsReferenceId?: string;
  localTable?: string;
  localEntityId?: string;
  locationId: string;
  locationName?: string | null;
  status?: string;
  lastSyncedAt: string | null;
}

export interface UnsyncedCanonicalItemDto {
  id?: string;
  table: string;
  entityId: string;
  entityName: string | null;
  locationId: string | null;
  locationName?: string | null;
  referenceType: string;
  mewsReferenceId: string;
  issue: string;
}

export interface DataSyncSummaryDto {
  totalReferences: number;
  healthyCount: number;
  staleCount: number;
  failedCount: number;
  unreconciledCount: number;
  staleMappingsCount: number;
  unsyncedCanonicalCount: number;
  lastSyncedAt: string | null;
  lastReconciledAt: string | null;
  lastFailureAt: string | null;
  lastFailureCode: string | null;
  staleThresholdHours: number;
}

export interface DataSyncStatusResponse {
  tenantId?: string;
  caller: {
    canTriggerSync: boolean;
  };
  summary: DataSyncSummaryDto;
  items: MewsReferenceSyncItemDto[];
  mappings: MewsMappingDto[];
  unsyncedCanonical: UnsyncedCanonicalItemDto[];
  recentSyncEvents: AuditLogEntryDto[];
  recentEvents?: AuditLogEntryDto[];
  events?: AuditLogEntryDto[];
}
