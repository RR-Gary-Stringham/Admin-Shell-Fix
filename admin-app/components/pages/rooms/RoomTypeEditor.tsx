"use client";

import { createAdminApi, type AdminApi } from "@lib/api.ts";
import { MediaAssetPicker } from "@components/globals/media-asset-picker.tsx";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader } from "@components/ui/card.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog.tsx";
import { HumanSelect } from "@components/ui/human-select.tsx";
import { Input } from "@components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select";
import { PhotoAssetField } from "@components/globals/photo-upload-editor.tsx";
import {
  type HotspotPhotoItem,
  PhotoHotspotTaggingLayout,
} from "@components/globals/photo-hotspot-tagging-layout.tsx";
import { StatusBadge } from "@components/globals/status-badge.tsx";
import { Switch } from "@components/ui/switch.tsx";
import { Tabs, TabsContent } from "@components/ui/tabs.tsx";
import { Textarea } from "@components/ui/textarea.tsx";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@components/ui/tooltip.tsx";
import {
  AlertCircle,
  Building,
  CheckCircle2,
  Image,
  Info,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ItemLayout } from "@components/layouts/ItemLayout";
import { PageLayout } from "@components/layouts/PageLayout";
import type { SectionPageMeta } from "@components/layouts/section-layout-types";
import { useRouter } from "next/navigation";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAdminLocation } from "@lib/property-context.tsx";
import { SmartImage } from "@/components/globals/SmartImage.tsx";

function FieldHelp({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-foreground">
      <span>{label}</span>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`About ${label}`}
            >
              <Info className="size-3" aria-hidden="true" />
            </button>
          }
        />
        <TooltipContent className="max-w-xs">{description}</TooltipContent>
      </Tooltip>
    </span>
  );
}

function NumberStepper({
  label,
  description,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  description: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <FieldHelp label={label} description={description} />
      <div className="inline-flex h-10 w-40 max-w-full items-center justify-between overflow-hidden rounded-md border border-input bg-background px-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="size-4" />
        </Button>
        <span
          className="min-w-10 px-2 text-center text-sm font-semibold tabular-nums"
          aria-live="polite"
        >
          {String(Math.max(min, value)).padStart(2, "0")}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label}`}
        >
          <Plus className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function BooleanSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex min-h-10 w-full max-w-56 items-center justify-between gap-4">
      <FieldHelp label={label} description={description} />
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

export interface RoomsEditorPanelProps {
  api?: AdminApi;
  pageMeta?: SectionPageMeta;
  initialItemId?: string;
}

interface RoomSummary {
  id: string;
  location_id: string;
  name: string;
  full_name: string | null;
  short_name: string | null;
  name_split_2: string | null;
  slug: string | null;
  active: number;
  square_feet: number | null;
  number_of_beds: number;
  number_of_bedrooms: number;
  building_id: string | null;
  building_name: string;
  room_class_id: string | null;
  room_class_name: string;
  bed_type_id: string | null;
  bed_type_name: string;
  group_id: string | null;
  group_name: string;
  mews_room_category_id: string | null;
  publication_state: "draft" | "published" | "archived";
  published_at: string | null;
  unit_count: number;
  photo_count: number;
  number_of_units?: number;
  sort_order?: number;
  primary_photo_url?: string | null;
}

interface RoomLookups {
  properties: Array<{ id: string; name: string; code: string; slug?: string }>;
  buildings: Array<{
    id: string;
    property_id?: string;
    location_id?: string;
    name: string;
    code: string;
    slug?: string;
    sort_order?: number;
  }>;
  roomClasses: Array<{
    id: string;
    name: string;
    code: string;
    sort_order?: number;
  }>;
  bedTypes: Array<{
    id: string;
    name: string;
    code: string;
    description?: string | null;
    sort_order?: number;
  }>;
  roomTypeGroups: Array<{
    id: string;
    location_id?: string;
    name: string;
    code: string;
    description: string | null;
    section_status?: string;
  }>;
  reviewSources: Array<{
    id: string;
    name: string;
    code: string;
    sort_order?: number;
  }>;
  matchInterests: Array<{
    id: string;
    name: string;
    code: string;
    sort_order?: number;
  }>;
  amenities: Array<{
    id: string;
    name: string;
    category: string;
    icon_name: string | null;
  }>;
  policies: Array<{
    id: string;
    name: string;
    policy_type?: string;
    type_id?: string;
    description?: string | null;
    short_description?: string | null;
    summary_text?: string | null;
  }>;
  physicalRooms?: Array<{
    id: string;
    location_id?: string;
    name: string;
    inventory_kind?: string;
    room_type_id?: string;
    room_type_name?: string;
  }>;
}

export function RoomTypeEditor({
  api: providedApi,
  pageMeta,
  initialItemId,
}: RoomsEditorPanelProps) {
  const router = useRouter();
  const { currentProperty, tenantId, canEdit = true } = useAdminLocation();
  const currentPropertyId = currentProperty?.id;
  const api = useMemo(
    () => providedApi ?? createAdminApi({ locationId: currentPropertyId }),
    [providedApi, currentPropertyId],
  );

  const [lookups, setLookups] = useState<RoomLookups | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(
    initialItemId ?? null,
  );
  const [roomDetail, setRoomDetail] = useState<any | null>(null);

  const [searchFilter, setSearchFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const detailRequest = useRef(0);
  const [activeTab, setActiveTab] = useState<
    "details" | "photos" | "amenities" | "policies" | "reviews" | "matching"
  >("details");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  // Editable form state for Details tab
  const [detailsForm, setDetailsForm] = useState({
    name: "",
    full_name: "",
    short_name: "",
    name_split_2: "",
    slug: "",
    short_description: "",
    long_description: "",
    benefit_statement: "",
    location_id: "",
    building_id: "",
    room_class_id: "",
    bed_type_id: "",
    group_id: "",
    square_feet: 0,
    number_of_units: 1,
    number_of_beds: 1,
    number_of_bedrooms: 1,
    sort_order: 0,
    is_suite: false,
    is_room: true,
    component_room: false,
    active: 1,
  });
  const [savedDetailsSnapshot, setSavedDetailsSnapshot] = useState<string>("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [primaryPhotoDraftUrl, setPrimaryPhotoDraftUrl] = useState<
    string | null
  >(null);
  const roomPhotoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [reviewPreviewOpen, setReviewPreviewOpen] = useState(false);

  useEffect(() => {
    setSelectedRoomId(initialItemId ?? null);
    if (initialItemId) {
      setDetailLoading(true);
    } else {
      setRoomDetail(null);
      setPrimaryPhotoDraftUrl(null);
    }
  }, [initialItemId]);

  // Physical unit form
  const [newUnitNumber, setNewUnitNumber] = useState("");
  const [newUnitInventoryKind, setNewUnitInventoryKind] = useState<
    "physical-room" | "component-room"
  >("physical-room");

  // Component form
  const [newCompParentUnitId, setNewCompParentUnitId] = useState("");
  const [newCompChildUnitId, setNewCompChildUnitId] = useState("");

  // Photos state
  const [photosList, setPhotosList] = useState<any[]>([]);
  const [newPhotoAssetId, setNewPhotoAssetId] = useState("");

  // Amenities state
  const [amenitiesList, setAmenitiesList] = useState<any[]>([]);
  const [selectedAmenityIdToAdd, setSelectedAmenityIdToAdd] = useState("");
  const [amenitySearch, setAmenitySearch] = useState("");
  const [mewsCategories, setMewsCategories] = useState<any[]>([]);
  const [mewsCategorySearch, setMewsCategorySearch] = useState("");
  const [selectedMewsCategoryId, setSelectedMewsCategoryId] = useState("");

  // Policies state
  const [policiesList, setPoliciesList] = useState<any[]>([]);
  const [selectedPolicyIdToAdd, setSelectedPolicyIdToAdd] = useState("");

  // Reviews state
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [editingReview, setEditingReview] = useState<any | null>(null);
  const [reviewDialogMode, setReviewDialogMode] = useState<
    "add" | "edit" | null
  >(null);
  const [reviewForm, setReviewForm] = useState({
    reviewerName: "",
    quote: "",
    reviewSourceId: "",
    reviewDate: new Date().toISOString().slice(0, 10),
    reviewUrl: "",
    status: "published",
  });

  // Matching state
  const [matchingProfile, setMatchingProfile] = useState({
    tagline: "",
    description: "",
    dogPolicy: "unknown",
    agePolicy: "none",
  });
  const [partyScores, setPartyScores] = useState({
    partner: 5,
    friends: 4,
    family: 2,
    solo: 4,
  });
  const [featuresState, setFeaturesState] = useState({
    indoorTub: false,
    outdoorSoak: false,
    privateDeck: false,
    scenicView: false,
    ownPlace: false,
    simpleCozy: false,
    heatedFloors: false,
    fireplace: false,
    fullKitchen: false,
    separateLivingRoom: false,
  });
  const [interestScoresState, setInterestScoresState] = useState<any[]>([]);

  // 1. Fetch Lookups & Rooms
  const loadData = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [lookupsRes, roomsRes] = await Promise.all([
        api.get<RoomLookups>("/api/admin/room-lookups"),
        api.get<{ items: RoomSummary[] }>("/api/admin/rooms", {
          detailed: "true",
        }),
      ]);
      setLookups(lookupsRes);
      setRooms(roomsRes.items || []);

      if (roomsRes.items && roomsRes.items.length > 0) {
        setSelectedRoomId((prev) =>
          prev && roomsRes.items.some((r) => r.id === prev) ? prev : null,
        );
      } else {
        setSelectedRoomId(null);
      }
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to load room catalog data.",
      });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!currentProperty.id) return;
    let cancelled = false;
    const run = async () => {
      try {
        const [lookupsRes, roomsRes] = await Promise.all([
          api.get<RoomLookups>("/api/admin/room-lookups"),
          api.get<{ items: RoomSummary[] }>("/api/admin/rooms", {
            detailed: "true",
          }),
        ]);
        if (cancelled) return;
        setLookups(lookupsRes);
        setRooms(roomsRes.items || []);

        if (roomsRes.items && roomsRes.items.length > 0) {
          setSelectedRoomId((prev) =>
            prev && roomsRes.items.some((r) => r.id === prev) ? prev : null,
          );
        } else {
          setSelectedRoomId(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setFeedback({
            tone: "error",
            message:
              err instanceof Error
                ? err.message
                : "Failed to load room catalog data.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [api, currentProperty.id]);

  // 2. Fetch Selected Room Detail
  const loadRoomDetail = useCallback(
    async (roomId: string) => {
      const request = ++detailRequest.current;
      setDetailLoading(true);
      try {
        const data = await api.get<any>(
          `/api/admin/rooms/${encodeURIComponent(roomId)}`,
        );
        if (request !== detailRequest.current) return;
        setRoomDetail(data);

        const r = data.room;
        const nextDetailsForm = {
          name: r.name || "",
          full_name: r.full_name || "",
          short_name: r.short_name || "",
          name_split_2: r.name_split_2 || "",
          slug: r.slug || "",
          short_description: r.short_description || "",
          long_description: r.long_description || "",
          benefit_statement: r.benefit_statement || "",
          location_id: r.location_id || "",
          building_id: r.building_id || "",
          room_class_id: r.room_class_id || "",
          bed_type_id: r.bed_type_id || "",
          group_id: r.group_id || "",
          square_feet: r.square_feet || 0,
          number_of_units: r.number_of_units ?? data.physicalRooms?.length ?? 1,
          number_of_beds: r.number_of_beds ?? r.bed_count ?? 1,
          number_of_bedrooms: r.number_of_bedrooms ?? r.bedroom_count ?? 1,
          sort_order: r.sort_order ?? 0,
          is_suite: !!r.is_suite,
          is_room: r.is_room === undefined ? true : !!r.is_room,
          component_room: !!r.component_room,
          active: r.active !== undefined ? r.active : 1,
        };
        setDetailsForm(nextDetailsForm);
        setSavedDetailsSnapshot(JSON.stringify(nextDetailsForm));
        setPrimaryPhotoDraftUrl(null);
        setSelectedMewsCategoryId(r.mews_room_category_id || "");
        try {
          const sync = await api.get<any>("/api/admin/data-sync", {
            location: r.location_id || undefined,
            referenceType: "room_category",
          });
          setMewsCategories(
            (sync.items || []).filter(
              (entry: any) =>
                entry.referenceType === "room_category" &&
                entry.status !== "retired",
            ),
          );
        } catch {
          setMewsCategories([]);
        }

        setPhotosList(data.photos || []);
        setAmenitiesList(data.amenities || []);
        setPoliciesList(data.policies || []);
        setReviewsList(data.reviews || []);

        if (data.matching) {
          setMatchingProfile({
            tagline: data.matching.profile?.tagline || "",
            description: data.matching.profile?.description || "",
            dogPolicy:
              data.matching.profile?.dogPolicy ||
              data.matching.profile?.dog_policy ||
              "unknown",
            agePolicy:
              data.matching.profile?.agePolicy ||
              data.matching.profile?.age_policy ||
              "none",
          });
          setPartyScores({
            partner: data.matching.partyScores?.partner ?? 5,
            friends: data.matching.partyScores?.friends ?? 4,
            family: data.matching.partyScores?.family ?? 2,
            solo: data.matching.partyScores?.solo ?? 4,
          });
          setFeaturesState({
            indoorTub: !!data.matching.features?.indoorTub,
            outdoorSoak: !!data.matching.features?.outdoorSoak,
            privateDeck: !!data.matching.features?.privateDeck,
            scenicView: !!data.matching.features?.scenicView,
            ownPlace: !!data.matching.features?.ownPlace,
            simpleCozy: !!data.matching.features?.simpleCozy,
            heatedFloors: !!data.matching.features?.heatedFloors,
            fireplace: !!data.matching.features?.fireplace,
            fullKitchen: !!data.matching.features?.fullKitchen,
            separateLivingRoom: !!data.matching.features?.separateLivingRoom,
          });
          setInterestScoresState(data.matching.interestScores || []);
        }
      } catch (err: any) {
        if (request !== detailRequest.current) return;
        setFeedback({
          tone: "error",
          message: err?.message || "Failed to load room details.",
        });
      } finally {
        if (request === detailRequest.current) setDetailLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (!selectedRoomId) {
      detailRequest.current++;
      return;
    }
    const request = ++detailRequest.current;
    const run = async () => {
      try {
        const data = await api.get<any>(
          `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}`,
        );
        if (request !== detailRequest.current) return;
        setRoomDetail(data);

        const r = data.room;
        const nextDetailsForm = {
          name: r.name || "",
          full_name: r.full_name || "",
          short_name: r.short_name || "",
          name_split_2: r.name_split_2 || "",
          slug: r.slug || "",
          short_description: r.short_description || "",
          long_description: r.long_description || "",
          benefit_statement: r.benefit_statement || "",
          location_id: r.location_id || "",
          building_id: r.building_id || "",
          room_class_id: r.room_class_id || "",
          bed_type_id: r.bed_type_id || "",
          group_id: r.group_id || "",
          square_feet: r.square_feet || 0,
          number_of_units: r.number_of_units ?? data.physicalRooms?.length ?? 1,
          number_of_beds: r.number_of_beds ?? r.bed_count ?? 1,
          number_of_bedrooms: r.number_of_bedrooms ?? r.bedroom_count ?? 1,
          sort_order: r.sort_order ?? 0,
          is_suite: !!r.is_suite,
          is_room: r.is_room === undefined ? true : !!r.is_room,
          component_room: !!r.component_room,
          active: r.active !== undefined ? r.active : 1,
        };
        setDetailsForm(nextDetailsForm);
        setSavedDetailsSnapshot(JSON.stringify(nextDetailsForm));
        setPrimaryPhotoDraftUrl(null);
        setSelectedMewsCategoryId(r.mews_room_category_id || "");
        try {
          const sync = await api.get<any>("/api/admin/data-sync", {
            location: r.location_id || undefined,
            referenceType: "room_category",
          });
          if (request !== detailRequest.current) return;
          setMewsCategories(
            (sync.items || []).filter(
              (entry: any) =>
                entry.referenceType === "room_category" &&
                entry.status !== "retired",
            ),
          );
        } catch {
          if (request === detailRequest.current) setMewsCategories([]);
        }

        if (request !== detailRequest.current) return;
        setPhotosList(data.photos || []);
        setAmenitiesList(data.amenities || []);
        setPoliciesList(data.policies || []);
        setReviewsList(data.reviews || []);

        if (data.matching) {
          setMatchingProfile({
            tagline: data.matching.profile?.tagline || "",
            description: data.matching.profile?.description || "",
            dogPolicy:
              data.matching.profile?.dogPolicy ||
              data.matching.profile?.dog_policy ||
              "unknown",
            agePolicy:
              data.matching.profile?.agePolicy ||
              data.matching.profile?.age_policy ||
              "none",
          });
          setPartyScores({
            partner: data.matching.partyScores?.partner ?? 5,
            friends: data.matching.partyScores?.friends ?? 4,
            family: data.matching.partyScores?.family ?? 2,
            solo: data.matching.partyScores?.solo ?? 4,
          });
          setFeaturesState({
            indoorTub: !!data.matching.features?.indoorTub,
            outdoorSoak: !!data.matching.features?.outdoorSoak,
            privateDeck: !!data.matching.features?.privateDeck,
            scenicView: !!data.matching.features?.scenicView,
            ownPlace: !!data.matching.features?.ownPlace,
            simpleCozy: !!data.matching.features?.simpleCozy,
            heatedFloors: !!data.matching.features?.heatedFloors,
            fireplace: !!data.matching.features?.fireplace,
            fullKitchen: !!data.matching.features?.fullKitchen,
            separateLivingRoom: !!data.matching.features?.separateLivingRoom,
          });
          setInterestScoresState(data.matching.interestScores || []);
        }
      } catch (err: unknown) {
        if (request !== detailRequest.current) return;
        setFeedback({
          tone: "error",
          message:
            err instanceof Error ? err.message : "Failed to load room details.",
        });
      } finally {
        if (request === detailRequest.current) setDetailLoading(false);
      }
    };
    void run();
  }, [api, selectedRoomId]);

  // Filtered rooms list for navigation
  const filteredRooms = useMemo(() => {
    return rooms
      .filter((room) => {
        if (statusFilter !== "all" && room.publication_state !== statusFilter)
          return false;
        if (searchFilter.trim()) {
          const query = searchFilter.toLowerCase();
          const matchesName = room.name.toLowerCase().includes(query);
          const matchesGroup = (room.group_name || "")
            .toLowerCase()
            .includes(query);
          const matchesBuilding = (room.building_name || "")
            .toLowerCase()
            .includes(query);
          return matchesName || matchesGroup || matchesBuilding;
        }
        return true;
      })
      .sort((a, b) =>
        sort === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name),
      );
  }, [rooms, statusFilter, searchFilter, sort]);

  // 3. Handlers for Details Tab
  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.patch(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}`,
        detailsForm,
      );
      setSavedDetailsSnapshot(JSON.stringify(detailsForm));
      setFeedback({
        tone: "success",
        message: "Room details saved successfully.",
      });
      await loadRoomDetail(selectedRoomId);
      // Refresh room item in list
      setRooms((prev) =>
        prev.map((r) =>
          r.id === selectedRoomId
            ? {
                ...r,
                name: detailsForm.name,
                full_name: detailsForm.full_name,
                short_name: detailsForm.short_name,
                active: detailsForm.active,
                location_id: detailsForm.location_id,
                building_id: detailsForm.building_id,
                room_class_id: detailsForm.room_class_id,
                bed_type_id: detailsForm.bed_type_id,
                group_id: detailsForm.group_id,
                square_feet: detailsForm.square_feet,
                number_of_units: detailsForm.number_of_units,
                number_of_beds: detailsForm.number_of_beds,
                number_of_bedrooms: detailsForm.number_of_bedrooms,
                sort_order: detailsForm.sort_order,
              }
            : r,
        ),
      );
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to update room details.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRelinkMewsCategory = async () => {
    if (!selectedRoomId || !selectedMewsCategoryId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.post(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/mews-category`,
        { mewsRoomCategoryId: selectedMewsCategoryId },
      );
      setFeedback({ tone: "success", message: "Mews room category relinked." });
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to relink Mews room category.",
      });
    } finally {
      setSaving(false);
    }
  };

  // Add Physical Unit
  const handleAddPhysicalUnit = async () => {
    if (!selectedRoomId || !newUnitNumber.trim()) return;
    try {
      await api.post(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/physical-rooms`,
        {
          name: newUnitNumber.trim(),
          inventory_kind: newUnitInventoryKind,
        },
      );
      setNewUnitNumber("");
      await loadRoomDetail(selectedRoomId);
      setFeedback({ tone: "success", message: `Unit ${newUnitNumber} added.` });
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to add physical unit.",
      });
    }
  };

  // Delete Physical Unit
  const handleDeletePhysicalUnit = async (unitId: string) => {
    if (!selectedRoomId) return;
    try {
      await api.delete(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/physical-rooms/${encodeURIComponent(unitId)}`,
      );
      await loadRoomDetail(selectedRoomId);
      setFeedback({ tone: "success", message: "Physical unit removed." });
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to delete physical unit.",
      });
    }
  };

  // Add Room Component
  const handleAddComponent = async () => {
    if (!selectedRoomId || !newCompParentUnitId || !newCompChildUnitId) return;
    try {
      await api.post(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/components`,
        {
          parent_room_id: newCompParentUnitId,
          component_room_id: newCompChildUnitId,
        },
      );
      setNewCompChildUnitId("");
      await loadRoomDetail(selectedRoomId);
      setFeedback({ tone: "success", message: "Room space component added." });
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to add room component.",
      });
    }
  };

  // Delete Room Component
  const handleDeleteComponent = async (
    parentRoomId: string,
    compId: string,
  ) => {
    if (!selectedRoomId) return;
    try {
      await api.delete(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/components/${encodeURIComponent(parentRoomId)}/${encodeURIComponent(compId)}`,
      );
      await loadRoomDetail(selectedRoomId);
      setFeedback({ tone: "success", message: "Component removed." });
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to remove component.",
      });
    }
  };

  // 4. Photos Handlers
  const resolveAmenityIdByName = (name: string): string | undefined => {
    const target = name.trim().toLowerCase();
    if (!target) return undefined;
    const fromRoom = amenitiesList.find(
      (a) =>
        String(a?.name ?? "")
          .trim()
          .toLowerCase() === target,
    );
    if (fromRoom?.amenityId || fromRoom?.id) {
      return String(fromRoom.amenityId || fromRoom.id);
    }
    const fromLookup = lookups?.amenities?.find(
      (a) =>
        String(a?.name ?? "")
          .trim()
          .toLowerCase() === target,
    );
    return fromLookup?.id ? String(fromLookup.id) : undefined;
  };

  const handleSavePhotos = async (overridePhotos?: any[]) => {
    if (!selectedRoomId) return;
    const targetPhotos = overridePhotos ?? photosList;
    setSaving(true);
    setFeedback(null);
    try {
      await api.put(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/photos`,
        {
          items: targetPhotos.map((p, idx) => ({
            id:
              p.placementId && !p.placementId.startsWith("temp-")
                ? p.placementId
                : p.id && !p.id.startsWith("temp-")
                  ? p.id
                  : undefined,
            mediaAssetId: p.mediaAssetId,
            displayOrder: idx + 1,
            excluded: !!p.excluded,
            caption: p.caption || "",
            altText: p.altText || "",
            hotspots: Array.isArray(p.hotspots)
              ? p.hotspots.map((pin: any, pIdx: number) => {
                  const amenityName = String(
                    pin.amenityName || pin.name || pin.label || "",
                  );
                  return {
                    id: pin.id ? String(pin.id) : undefined,
                    amenityId:
                      pin.amenityId || resolveAmenityIdByName(amenityName),
                    amenityName,
                    x: typeof pin.x === "number" ? pin.x : 50,
                    y: typeof pin.y === "number" ? pin.y : 50,
                    displayOrder: pIdx,
                  };
                })
              : [],
          })),
        },
      );
      setFeedback({
        tone: "success",
        message: overridePhotos
          ? "Photo alt text and hotspot tags saved."
          : "Photo gallery updated successfully.",
      });
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to update photos.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddPhotoPlacement = () => {
    if (!newPhotoAssetId.trim()) return;
    setPhotosList((prev) => [
      ...prev,
      {
        placementId: `temp-${Date.now()}`,
        mediaAssetId: newPhotoAssetId.trim(),
        displayOrder: prev.length + 1,
        excluded: false,
        caption: "",
        altText: "",
        filename: newPhotoAssetId.trim(),
        sourceUrl: null,
      },
    ]);
    setNewPhotoAssetId("");
  };

  const handleRemovePhotoPlacement = (index: number) => {
    setPhotosList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMovePhoto = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= photosList.length) return;
    setPhotosList((prev) => {
      const copy = [...prev];
      const item = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = item;
      return copy;
    });
  };

  // 5. Amenities Handlers
  const handleSaveAmenities = async () => {
    if (!selectedRoomId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.put(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/amenities`,
        {
          items: amenitiesList.map((a, idx) => ({
            amenityId: a.amenityId,
            displayOrder: idx + 1,
            excluded: !!a.excluded,
          })),
        },
      );
      setFeedback({
        tone: "success",
        message: "Amenities assignments saved successfully.",
      });
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to update amenities.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddAmenity = () => {
    if (!selectedAmenityIdToAdd) return;
    const lookupItem = lookups?.amenities.find(
      (a) => a.id === selectedAmenityIdToAdd,
    );
    if (!lookupItem) return;
    if (amenitiesList.some((a) => a.amenityId === selectedAmenityIdToAdd)) {
      setFeedback({
        tone: "error",
        message: "Amenity is already assigned to this room.",
      });
      return;
    }
    setAmenitiesList((prev) => [
      ...prev,
      {
        roomAmenityId: `temp-${Date.now()}`,
        amenityId: lookupItem.id,
        name: lookupItem.name,
        category: lookupItem.category,
        displayOrder: prev.length + 1,
        excluded: false,
        autoIncluded: false,
        iconName: lookupItem.icon_name,
      },
    ]);
    setSelectedAmenityIdToAdd("");
  };

  const handleRemoveAmenity = (index: number) => {
    setAmenitiesList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveAmenity = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= amenitiesList.length) return;
    setAmenitiesList((prev) => {
      const copy = [...prev];
      const item = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = item;
      return copy;
    });
  };

  const handleToggleAmenityExcluded = (index: number) => {
    setAmenitiesList((prev) =>
      prev.map((a, i) => (i === index ? { ...a, excluded: !a.excluded } : a)),
    );
  };

  // 6. Policies Handlers
  const handleSavePolicies = async () => {
    if (!selectedRoomId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.put(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/policies`,
        {
          items: policiesList.map((p, idx) => ({
            policyId: p.policyId,
            displayOrder: idx + 1,
          })),
        },
      );
      setFeedback({ tone: "success", message: "Policies saved successfully." });
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to update policies.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddPolicy = () => {
    if (!selectedPolicyIdToAdd) return;
    const lookupItem = lookups?.policies.find(
      (p) => p.id === selectedPolicyIdToAdd,
    );
    if (!lookupItem) return;
    if (policiesList.some((p) => p.policyId === selectedPolicyIdToAdd)) {
      setFeedback({
        tone: "error",
        message: "Policy is already assigned to this room.",
      });
      return;
    }
    setPoliciesList((prev) => [
      ...prev,
      {
        roomPolicyId: `temp-${Date.now()}`,
        policyId: lookupItem.id,
        name: lookupItem.name,
        policyType: lookupItem.policy_type || lookupItem.type_id || "room_type",
        description:
          lookupItem.description ||
          lookupItem.short_description ||
          lookupItem.summary_text ||
          "",
        displayOrder: prev.length + 1,
      },
    ]);
    setSelectedPolicyIdToAdd("");
  };

  const handleRemovePolicy = (index: number) => {
    setPoliciesList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMovePolicy = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= policiesList.length) return;
    setPoliciesList((prev) => {
      const copy = [...prev];
      const item = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = item;
      return copy;
    });
  };

  // 7. Reviews Handlers
  const handleOpenAddReview = () => {
    setReviewForm({
      reviewerName: "",
      quote: "",
      reviewSourceId: lookups?.reviewSources[0]?.id || "",
      reviewDate: new Date().toISOString().slice(0, 10),
      reviewUrl: "",
      status: "published",
    });
    setEditingReview(null);
    setReviewDialogMode("add");
  };

  const handleOpenEditReview = (rev: any) => {
    setReviewForm({
      reviewerName: rev.reviewerName || "",
      quote: rev.quote || "",
      reviewSourceId: rev.reviewSourceId || rev.review_source || "",
      reviewDate: rev.reviewDate
        ? rev.reviewDate.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      reviewUrl: rev.reviewUrl || rev.review_url || "",
      status: rev.status || "published",
    });
    setEditingReview(rev);
    setReviewDialogMode("edit");
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomId) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (reviewDialogMode === "add") {
        await api.post(
          `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/reviews`,
          reviewForm,
        );
        setFeedback({ tone: "success", message: "Review created." });
      } else if (reviewDialogMode === "edit" && editingReview) {
        await api.patch(
          `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/reviews/${encodeURIComponent(editingReview.id)}`,
          reviewForm,
        );
        setFeedback({ tone: "success", message: "Review updated." });
      }
      setReviewDialogMode(null);
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to save review.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!selectedRoomId) return;
    try {
      await api.delete(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/reviews/${encodeURIComponent(reviewId)}`,
      );
      setFeedback({ tone: "success", message: "Review deleted." });
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to delete review.",
      });
    }
  };

  // 8. Matching Handlers
  const handleSaveMatching = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.put(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/matching`,
        {
          profile: matchingProfile,
          partyScores,
          features: featuresState,
          interestScores: interestScoresState.map((item) => ({
            interestId: item.interestId,
            score: Number(item.score) || 0,
            basis: item.basis || null,
            reason: item.reason || null,
          })),
        },
      );
      setFeedback({
        tone: "success",
        message: "Room matching profile saved successfully.",
      });
      await loadRoomDetail(selectedRoomId);
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to save matching profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  // 9. Publish Handler
  const handlePublishRoom = async (
    state: "draft" | "published" | "archived",
  ) => {
    if (!selectedRoomId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.post(
        `/api/admin/rooms/${encodeURIComponent(selectedRoomId)}/publish`,
        { state },
      );
      setFeedback({ tone: "success", message: `Room marked as ${state}.` });
      await loadRoomDetail(selectedRoomId);
      setRooms((prev) =>
        prev.map((r) =>
          r.id === selectedRoomId ? { ...r, publication_state: state } : r,
        ),
      );
    } catch (err: any) {
      setFeedback({
        tone: "error",
        message: err?.message || "Failed to update publication status.",
      });
    } finally {
      setSaving(false);
    }
  };

  // Lookups dictionaries for HumanSelect
  const buildingOptions = useMemo(() => {
    if (!lookups) return [];
    return lookups.buildings.map((b) => ({
      value: b.id,
      label: b.name,
      description: b.code || b.slug ? `Code: ${b.code || b.slug}` : undefined,
    }));
  }, [lookups]);

  const roomClassOptions = useMemo(() => {
    if (!lookups) return [];
    return lookups.roomClasses.map((c) => ({
      value: c.id,
      label: c.name,
      description: c.code ? `Code: ${c.code}` : undefined,
    }));
  }, [lookups]);

  const bedTypeOptions = useMemo(() => {
    if (!lookups) return [];
    return lookups.bedTypes.map((b) => ({
      value: b.id,
      label: b.name,
      description: b.description || (b.code ? `Code: ${b.code}` : undefined),
    }));
  }, [lookups]);

  const groupOptions = useMemo(() => {
    if (!lookups) return [];
    return lookups.roomTypeGroups.map((g) => ({
      value: g.id,
      label: g.name,
      description: g.description
        ? `Status: ${g.description}`
        : g.code
          ? `Code: ${g.code}`
          : undefined,
    }));
  }, [lookups]);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);
  const detailsDirty =
    Boolean(savedDetailsSnapshot) &&
    JSON.stringify(detailsForm) !== savedDetailsSnapshot;
  const pubState =
    roomDetail?.publication?.state ||
    selectedRoom?.publication_state ||
    "draft";
  const roomStatusLabel = detailsDirty
    ? "Unsaved changes"
    : pubState === "published"
      ? "Published"
      : pubState === "archived"
        ? "Archived"
        : "Draft";
  const primaryPhoto =
    photosList.find((p) => !p.excluded) ?? photosList[0] ?? null;
  const primaryPhotoUrl =
    primaryPhotoDraftUrl ?? primaryPhoto?.sourceUrl ?? null;

  const hotspotPhotos: HotspotPhotoItem[] = useMemo(
    () =>
      photosList.map((photo, idx) => ({
        id: String(
          photo.placementId || photo.id || photo.mediaAssetId || `photo-${idx}`,
        ),
        label: photo.filename || `Photo ${idx + 1}`,
        altText: photo.altText || "",
        imageUrl: photo.sourceUrl || null,
        pins: Array.isArray(photo.hotspots)
          ? photo.hotspots.map((pin: any, pIdx: number) => ({
              id: String(pin.id || `pin-${pIdx}`),
              amenityName: String(
                pin.amenityName || pin.name || pin.label || "Amenity",
              ),
              x: typeof pin.x === "number" ? pin.x : 50,
              y: typeof pin.y === "number" ? pin.y : 50,
            }))
          : [],
      })),
    [photosList],
  );

  const eligibleHotspotAmenities = useMemo(() => {
    const names = new Set<string>();
    for (const a of amenitiesList) {
      if (a?.name && !a.excluded) names.add(String(a.name));
    }
    if (names.size === 0) {
      for (const a of lookups?.amenities ?? []) {
        if (a?.name) names.add(String(a.name));
      }
    }
    return Array.from(names);
  }, [amenitiesList, lookups?.amenities]);

  function handleOpenRoom(roomId: string) {
    if (pageMeta) {
      router.push(`/rooms/${encodeURIComponent(roomId)}`);
      return;
    }
    setRoomDetail(null);
    setDetailLoading(true);
    setActiveTab("details");
    setSelectedRoomId(roomId);
  }

  function handleBackToRoomsList() {
    if (saving) return;
    detailRequest.current++;
    if (pageMeta) {
      router.push("/rooms");
      return;
    }
    setSelectedRoomId(null);
    setRoomDetail(null);
    setPrimaryPhotoDraftUrl(null);
  }

  function handleSwitchRoom(nextRoomId: string) {
    if (!nextRoomId || nextRoomId === selectedRoomId || saving) return;
    if (pageMeta) {
      router.push(`/rooms/${encodeURIComponent(nextRoomId)}`);
      return;
    }
    setRoomDetail(null);
    setDetailLoading(true);
    setSelectedRoomId(nextRoomId);
  }

  function formatRoomStatusLabel(room: RoomSummary): string {
    if (room.publication_state === "published") return "Published";
    if (room.publication_state === "archived") return "Archived";
    if (room.publication_state === "draft") return "Draft";
    return room.active === 0 ? "Inactive" : "Active";
  }

  const roomTabs = [
    { value: "details", label: "Details" },
    { value: "photos", label: "Photos" },
    { value: "amenities", label: "Amenities" },
    { value: "policies", label: "Policies" },
    { value: "reviews", label: "Reviews" },
    { value: "matching", label: "Matching" },
  ] as const;

  const statusFilterConfig = {
    id: "rooms-status-filter",
    value: statusFilter,
    onChange: setStatusFilter,
    ariaLabel: "Filter rooms by status",
    placeholder: "All statuses",
    options: [
      { value: "all", label: "All statuses" },
      { value: "published", label: "Published" },
      { value: "draft", label: "Draft" },
      { value: "archived", label: "Archived" },
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
    ],
  };

  const baseBreadcrumb = pageMeta?.breadcrumb ?? [{ label: "Room Types" }];
  const roomTitle =
    detailsForm.name ||
    selectedRoom?.name ||
    (detailLoading ? "Loading room…" : "Room Type");
  const itemBreadcrumb = [...baseBreadcrumb, { label: roomTitle }];

  const feedbackBanner = feedback ? (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
        feedback.tone === "success"
          ? "border-border bg-accent/20 text-foreground"
          : "border-destructive/20 bg-destructive/10 text-destructive"
      }`}
    >
      <div className="flex items-center gap-2">
        {feedback.tone === "success" ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0" />
        )}
        <span>{feedback.message}</span>
      </div>
      <button
        type="button"
        onClick={() => setFeedback(null)}
        className="text-muted-foreground hover:text-foreground"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  return (
    <>
      {!selectedRoomId ? (
        <PageLayout
          breadcrumb={baseBreadcrumb}
          title={pageMeta?.title ?? "Room Types"}
          description={
            pageMeta?.description ??
            "Manage room categories, photos, amenities, policies, and matching signals."
          }
          directoryMode={true}
          searchValue={searchFilter}
          onSearchChange={setSearchFilter}
          searchPlaceholder="Search rooms..."
          searchAriaLabel="Search rooms"
          filters={[statusFilterConfig]}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          items={filteredRooms}
          keyExtractor={(room) => room.id}
          gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          emptyState={
            <div className="space-y-4">
              {feedbackBanner}
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  {loading && rooms.length === 0
                    ? "Loading rooms…"
                    : "No rooms match the selected filters."}
                </CardContent>
              </Card>
            </div>
          }
          renderCard={(room) => (
            <button
              type="button"
              aria-label={`Open room ${room.name}`}
              onClick={() => handleOpenRoom(room.id)}
              className="flex h-full cursor-pointer flex-col gap-4 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-foreground/3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-28 w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-border/80 bg-muted/15 text-xs text-muted-foreground">
                {room.primary_photo_url ? (
                  <SmartImage
                    src={room.primary_photo_url}
                    alt={room.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <Image
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    {room.photo_count ? `${room.photo_count} photos` : "Photo"}
                  </span>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 px-1">
                <div className="space-y-0.5">
                  <span className="block wrap-break-words text-sm font-semibold leading-snug text-foreground">
                    {room.name}
                  </span>
                  {room.building_name ? (
                    <span className="block truncate text-xs text-muted-foreground">
                      {room.building_name}
                    </span>
                  ) : null}
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatRoomStatusLabel(room)}
                </span>
              </div>
            </button>
          )}
          renderListItem={(room) => (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm transition-colors hover:bg-foreground/6">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => handleOpenRoom(room.id)}
                  className="cursor-pointer truncate border-0 bg-transparent p-0 text-left font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:underline"
                >
                  {room.name}
                </button>
                <p className="truncate text-xs text-muted-foreground">
                  {room.building_name || "—"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  {formatRoomStatusLabel(room)}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Edit ${room.name}`}
                  onClick={() => handleOpenRoom(room.id)}
                >
                  Edit
                </Button>
              </div>
            </div>
          )}
        />
      ) : (
        <PageLayout
          breadcrumb={itemBreadcrumb}
          title={pageMeta?.title ?? "Room Types"}
          description={
            pageMeta?.description ??
            "Manage room categories, photos, amenities, policies, and matching signals."
          }
          directoryMode={false}
        >
          <ItemLayout
            title={roomTitle}
            tooltip={
              selectedRoom?.building_name
                ? `${selectedRoom.building_name} · ${roomStatusLabel}`
                : roomStatusLabel
            }
            showTabs={true}
            tabs={roomTabs}
            activeTab={activeTab}
            onTabChange={(val) =>
              setActiveTab(val as typeof activeTab)
            }
            showDropdown={true}
            items={rooms.map((room) => ({
              id: room.id,
              title: room.name,
              subtitle: room.building_name || undefined,
              active: room.active !== 0,
            }))}
            selectedItemId={selectedRoomId}
            onSelectItem={handleSwitchRoom}
            dropdownLabel="Switch room"
            dropdownPlaceholder="Select room"
            showActiveToggle={true}
            isItemActive={detailsForm.active !== 0}
            onItemActiveChange={(checked) =>
              setDetailsForm((prev) => ({ ...prev, active: checked ? 1 : 0 }))
            }
          >
            <div className="min-w-0 space-y-6">
              {feedbackBanner}
              {!roomDetail ? (
                <div className="py-16 text-center text-muted-foreground">
                  {detailLoading ? (
                    <>
                      <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin" />
                      <p>Loading room details...</p>
                    </>
                  ) : (
                    <p role="alert">Room details could not be loaded.</p>
                  )}
                  <div className="mt-4">
                    <Button variant="outline" onClick={handleBackToRoomsList}>
                      Back to room types
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex min-w-0 flex-col gap-6">
                  {/* Tab Content Panels */}
                  <Tabs
                    value={activeTab}
                    onValueChange={(val: any) => setActiveTab(val)}
                  >
                    <div className="min-w-0">
                  {/* 1. DETAILS TAB */}
                  <TabsContent value="details" className="mt-0 space-y-6">
                    <form onSubmit={handleSaveDetails} className="space-y-6">
                      <TooltipProvider delay={200}>
                        {/* Row 1: Names & descriptions + Room photo */}
                        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
                          <Card className="min-w-0">
                            <CardHeader className="pb-0">
                              <h3 className="font-heading text-lg">
                                Names &amp; descriptions
                              </h3>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                  <FieldHelp
                                    label="Internal name *"
                                    description="Primary room type name shown throughout the admin and guest experience."
                                  />
                                  <Input
                                    type="text"
                                    required
                                    value={detailsForm.name}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        name: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Full name"
                                    description="Expanded marketing name used when more context is needed."
                                  />
                                  <Input
                                    type="text"
                                    value={detailsForm.full_name}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        full_name: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Short name"
                                    description="Compact room name used where display space is limited."
                                  />
                                  <Input
                                    type="text"
                                    value={detailsForm.short_name}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        short_name: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Benefit statement"
                                    description="Short headline describing the room's strongest guest benefit."
                                  />
                                  <Input
                                    type="text"
                                    value={detailsForm.benefit_statement}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        benefit_statement: e.target.value,
                                      })
                                    }
                                    placeholder="e.g. Clawfoot tub overlooking the Catskill mountains"
                                    className="w-full"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <FieldHelp
                                    label="Building"
                                    description="Building or house where this room category is physically located."
                                  />
                                  <HumanSelect
                                    options={buildingOptions.filter(
                                      (option: any) => {
                                        const source = lookups?.buildings.find(
                                          (building) =>
                                            building.id === option.value,
                                        );
                                        return (
                                          !detailsForm.location_id ||
                                          source?.property_id ===
                                            detailsForm.location_id ||
                                          source?.location_id ===
                                            detailsForm.location_id
                                        );
                                      },
                                    )}
                                    value={detailsForm.building_id}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        building_id: e.target.value,
                                      })
                                    }
                                    placeholder="Select building..."
                                  />
                                </div>
                              </div>

                              <div className="space-y-4">
                                <div>
                                  <FieldHelp
                                    label="Short description"
                                    description="Concise room summary used in cards and compact placements."
                                  />
                                  <Textarea
                                    rows={3}
                                    value={detailsForm.short_description}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        short_description: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Long description"
                                    description="Full editorial description used in detailed room views."
                                  />
                                  <Textarea
                                    rows={6}
                                    value={detailsForm.long_description}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        long_description: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          <Card className="min-w-0">
                            <CardContent className="flex h-full flex-col justify-between pt-(--ap-card-padding,1.5rem)">
                              <input
                                ref={roomPhotoFileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                aria-label="Upload room photo"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = URL.createObjectURL(file);
                                  setPrimaryPhotoDraftUrl(url);
                                  setFeedback({
                                    tone: "success",
                                    message: `Selected "${file.name}" for preview. Manage gallery placements in the Photos tab to persist.`,
                                  });
                                }}
                              />
                              <PhotoAssetField
                                label="Room photo"
                                tooltip="Primary room preview image. Use Choose Existing to open the Photos gallery."
                                src={primaryPhotoUrl}
                                alt={detailsForm.name || "Room photo"}
                                placeholder="Room photo preview"
                                previewClassName="min-h-52 w-full flex-1"
                                disabled={!canEdit}
                                removeDisabled={!primaryPhotoUrl}
                                onUpload={() =>
                                  roomPhotoFileInputRef.current?.click()
                                }
                                onChooseExisting={() => setActiveTab("photos")}
                                onRemove={() => {
                                  setPrimaryPhotoDraftUrl(null);
                                  if (primaryPhoto) {
                                    setPhotosList((prev) =>
                                      prev.filter((p) => p !== primaryPhoto),
                                    );
                                  }
                                }}
                              />
                            </CardContent>
                          </Card>
                        </div>

                        {/* Row 2: Room details (3-column blueprint grid) */}
                        <Card className="min-w-0">
                          <CardHeader className="pb-0">
                            <h3 className="font-heading text-lg">
                              Room details
                            </h3>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                              {/* Column 1: Square footage, Number of units, Bed type */}
                              <div className="flex min-w-0 flex-col gap-4">
                                <div>
                                  <FieldHelp
                                    label="Square footage"
                                    description="Approximate guest-facing room size."
                                  />
                                  <Input
                                    type="number"
                                    min={0}
                                    value={detailsForm.square_feet}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        square_feet: Number(e.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Number of units"
                                    description="Total sellable inventory units in this room category."
                                  />
                                  <Input
                                    type="number"
                                    min={0}
                                    value={detailsForm.number_of_units}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        number_of_units: Number(e.target.value),
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Bed type"
                                    description="Primary sleeping configuration used for room display and filtering."
                                  />
                                  <HumanSelect
                                    options={bedTypeOptions}
                                    value={detailsForm.bed_type_id}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        bed_type_id: e.target.value,
                                      })
                                    }
                                    placeholder="Choose bed type"
                                  />
                                </div>
                              </div>

                              {/* Column 2: Bedrooms stepper, Beds stepper, Display Order */}
                              <div className="flex min-w-0 flex-col items-center gap-4">
                                <NumberStepper
                                  label="Bedrooms"
                                  description="Number of separate bedrooms in this room category."
                                  value={detailsForm.number_of_bedrooms}
                                  onChange={(value) =>
                                    setDetailsForm({
                                      ...detailsForm,
                                      number_of_bedrooms: value,
                                    })
                                  }
                                />
                                <NumberStepper
                                  label="Beds"
                                  description="Number of sleeping beds in this room category."
                                  value={detailsForm.number_of_beds}
                                  onChange={(value) =>
                                    setDetailsForm({
                                      ...detailsForm,
                                      number_of_beds: value,
                                    })
                                  }
                                />
                                <div className="flex w-40 max-w-full flex-col items-center text-center">
                                  <FieldHelp
                                    label="Display Order"
                                    description="Numeric sort position used when listing room types."
                                  />
                                  <Input
                                    type="number"
                                    min={0}
                                    aria-label="Display Order"
                                    value={detailsForm.sort_order}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        sort_order: Number(e.target.value),
                                      })
                                    }
                                    className="w-full text-center"
                                  />
                                </div>
                              </div>

                              {/* Column 3: Suite, Room, Component toggles */}
                              <div className="flex min-w-0 flex-col items-center justify-center gap-4">
                                <BooleanSwitch
                                  label="Suite"
                                  description="Marks this category as a suite for merchandising and filtering."
                                  checked={detailsForm.is_suite}
                                  onChange={(checked) =>
                                    setDetailsForm({
                                      ...detailsForm,
                                      is_suite: checked,
                                    })
                                  }
                                />
                                <BooleanSwitch
                                  label="Room"
                                  description="Marks this category as a standard room inventory type."
                                  checked={detailsForm.is_room}
                                  onChange={(checked) =>
                                    setDetailsForm({
                                      ...detailsForm,
                                      is_room: checked,
                                    })
                                  }
                                />
                                <BooleanSwitch
                                  label="Component"
                                  description="Marks this category as a component-room parent that can contain linked physical spaces."
                                  checked={detailsForm.component_room}
                                  onChange={(checked) =>
                                    setDetailsForm({
                                      ...detailsForm,
                                      component_room: checked,
                                    })
                                  }
                                />
                              </div>
                            </div>

                            {/* Additional room metadata kept editable */}
                            <details className="mt-6 border-t border-border/60 pt-4">
                              <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">
                                Additional metadata (Property, Slug, Group, Room
                                Class)
                              </summary>
                              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                  <FieldHelp
                                    label="Property"
                                    description="Property this room type belongs to. Changing it clears building and group selections so they can be reassigned safely."
                                  />
                                  <Select
                                    value={detailsForm.location_id}
                                    onValueChange={(value) => {
                                      setDetailsForm({
                                        ...detailsForm,
                                        location_id: value ?? "",
                                        building_id: "",
                                        group_id: "",
                                      });
                                    }}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Select property..." />
                                    </SelectTrigger>

                                    <SelectContent>
                                      {lookups?.properties.map((property) => (
                                        <SelectItem
                                          key={property.id}
                                          value={property.id}
                                        >
                                          {property.name}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <FieldHelp
                                    label="URL Slug"
                                    description="Stable URL segment used for this room type."
                                  />
                                  <Input
                                    type="text"
                                    value={detailsForm.slug}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        slug: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Headline Split Name 2"
                                    description="Optional second line used for stylized room headlines."
                                  />
                                  <Input
                                    type="text"
                                    value={detailsForm.name_split_2}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        name_split_2: e.target.value,
                                      })
                                    }
                                    placeholder="e.g. at The Urban Cowboy"
                                    className="w-full"
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Room Type Group"
                                    description="Guest-facing merchandising group used to organize related room types."
                                  />
                                  <HumanSelect
                                    options={groupOptions}
                                    value={detailsForm.group_id}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        group_id: e.target.value,
                                      })
                                    }
                                    placeholder="Select group..."
                                  />
                                </div>
                                <div>
                                  <FieldHelp
                                    label="Room Class"
                                    description="Operational classification for this room category."
                                  />
                                  <HumanSelect
                                    options={roomClassOptions}
                                    value={detailsForm.room_class_id}
                                    onChange={(e) =>
                                      setDetailsForm({
                                        ...detailsForm,
                                        room_class_id: e.target.value,
                                      })
                                    }
                                    placeholder="Select room class..."
                                  />
                                </div>
                              </div>
                            </details>
                          </CardContent>
                        </Card>

                        {/* Row 3: Mews room category card */}
                        <Card className="min-w-0">
                          <CardHeader className="pb-0">
                            <h3 className="font-heading text-lg">
                              Mews room category
                            </h3>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="max-w-md space-y-2">
                              <FieldHelp
                                label="Mews room category"
                                description="Search categories imported from Mews and relink this room to the correct source category. Free-text IDs are not accepted."
                              />
                              <Input
                                type="search"
                                placeholder="Search imported category name or ID..."
                                value={mewsCategorySearch}
                                onChange={(e) =>
                                  setMewsCategorySearch(e.target.value)
                                }
                              />
                              <Select
                                value={selectedMewsCategoryId}
                                onValueChange={(value) => {
                                  setSelectedMewsCategoryId(value ?? "");
                                }}
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select category..." />
                                </SelectTrigger>

                                <SelectContent>
                                  {roomDetail?.room?.mews_room_category_id &&
                                    !mewsCategories.some(
                                      (entry: any) =>
                                        entry.referenceId ===
                                        roomDetail.room.mews_room_category_id,
                                    ) && (
                                      <SelectItem
                                        value={
                                          roomDetail.room.mews_room_category_id
                                        }
                                      >
                                        {roomDetail.room.name || "Current room"}{" "}
                                        ·{" "}
                                        {roomDetail.room.mews_room_category_id}
                                      </SelectItem>
                                    )}
                                  {mewsCategories
                                    .filter((entry: any) => {
                                      const query = mewsCategorySearch
                                        .trim()
                                        .toLowerCase();
                                      if (!query) return true;
                                      return `${entry.referenceName || ""} ${entry.referenceId || ""}`
                                        .toLowerCase()
                                        .includes(query);
                                    })
                                    .map((entry: any) => (
                                      <SelectItem
                                        key={entry.referenceId}
                                        value={entry.referenceId}
                                      >
                                        {entry.referenceName ||
                                          "Unnamed category"}{" "}
                                        · {entry.referenceId}
                                      </SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                              <div className="flex flex-wrap items-center gap-3 pt-1">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={
                                    saving ||
                                    !canEdit ||
                                    !selectedMewsCategoryId ||
                                    selectedMewsCategoryId ===
                                      roomDetail?.room?.mews_room_category_id
                                  }
                                  onClick={() =>
                                    void handleRelinkMewsCategory()
                                  }
                                >
                                  Relink category
                                </Button>
                                <span className="text-xs text-muted-foreground">
                                  Synced{" "}
                                  {roomDetail?.sourceMetadata
                                    ?.source_last_synced_utc
                                    ? new Date(
                                        roomDetail.sourceMetadata
                                          .source_last_synced_utc,
                                      ).toLocaleDateString()
                                    : "not yet"}
                                </span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Row 4: Publishing card */}
                        <Card className="min-w-0">
                          <CardHeader className="pb-0">
                            <h3 className="font-heading text-lg">Publishing</h3>
                          </CardHeader>
                          <CardContent className="space-y-3 text-sm">
                            <p className="text-muted-foreground">
                              Manage the guest-facing version of this room.
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                              <StatusBadge
                                label={
                                  pubState === "published"
                                    ? "Published"
                                    : pubState === "archived"
                                      ? "Archived"
                                      : "Draft"
                                }
                              />
                              {pubState !== "published" && (
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => handlePublishRoom("published")}
                                  disabled={saving || !canEdit}
                                >
                                  <Sparkles
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Publish
                                </Button>
                              )}
                              {pubState === "published" && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handlePublishRoom("draft")}
                                  disabled={saving || !canEdit}
                                >
                                  Revert to Draft
                                </Button>
                              )}
                              {pubState !== "archived" && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handlePublishRoom("archived")}
                                  disabled={saving || !canEdit}
                                >
                                  Archive
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>

                        {/* Row 5: Blueprint footer save/action bar */}
                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                          <StatusBadge label={roomStatusLabel} />
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleBackToRoomsList}
                              disabled={saving}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setPreviewOpen(true)}
                            >
                              Preview
                            </Button>
                            <Button
                              type="submit"
                              variant="outline"
                              disabled={saving || !canEdit}
                            >
                              {saving ? "Saving..." : "Save draft"}
                            </Button>
                            <Button
                              type="button"
                              variant="default"
                              disabled={saving || !canEdit || detailsDirty}
                              onClick={() => handlePublishRoom("published")}
                              title={
                                detailsDirty
                                  ? "Save draft before publishing changes"
                                  : undefined
                              }
                            >
                              Publish changes
                            </Button>
                          </div>
                        </div>
                      </TooltipProvider>
                    </form>

                    {/* Physical Units & Space Hierarchy Section */}
                    <Card className="space-y-6 p-(--ap-card-padding,1.5rem)">
                      <div>
                        <h3 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
                          <Building className="h-4 w-4 text-primary" />
                          Physical Units (
                          {roomDetail?.physicalRooms?.length || 0})
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Specific guestroom unit inventory associated with this
                          category.
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {roomDetail?.physicalRooms?.map((u: any) => (
                            <div
                              key={u.id}
                              className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-xs font-medium"
                            >
                              <span>Unit {u.name || u.unit_number}</span>
                              <span className="text-[10px] uppercase text-muted-foreground">
                                {u.inventory_kind || "physical-room"}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeletePhysicalUnit(u.id)}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Add Unit Form */}
                        <div className="mt-3 flex max-w-md flex-wrap items-center gap-2">
                          <Input
                            type="text"
                            placeholder="Unit name / #"
                            value={newUnitNumber}
                            onChange={(e) => setNewUnitNumber(e.target.value)}
                            className="w-36"
                          />
                          <Select
                            value={newUnitInventoryKind}
                            onValueChange={(value) => {
                              if (value == null) return;
                              setNewUnitInventoryKind(value as any);
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select inventory kind..." />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="physical-room">
                                physical-room
                              </SelectItem>
                              <SelectItem value="component-room">
                                component-room
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            type="button"
                            onClick={handleAddPhysicalUnit}
                            disabled={!canEdit}
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" /> Add Unit
                          </Button>
                        </div>
                      </div>

                      {/* Room Components / Space Hierarchy */}
                      <div>
                        <h3 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
                          <Layers className="h-4 w-4 text-primary" />
                          Room Components &amp; Spaces (
                          {roomDetail?.components?.length || 0})
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Physical units linked as components under a
                          component-room parent.
                        </p>

                        <div className="mt-3 space-y-2">
                          {roomDetail?.components?.map((c: any) => (
                            <div
                              key={`${c.parent_room_id || c.room_id}-${c.component_room_id}`}
                              className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-2.5 text-xs"
                            >
                              <div>
                                <span className="font-semibold text-foreground">
                                  {c.room_name || c.parent_room_id}
                                </span>
                                <span className="mx-1 text-muted-foreground">
                                  →
                                </span>
                                <span className="text-foreground">
                                  {c.component_room_name || c.component_room_id}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteComponent(
                                    c.parent_room_id || c.room_id,
                                    c.component_room_id,
                                  )
                                }
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Add Component Form */}
                        <div className="mt-3 flex max-w-xl flex-wrap items-center gap-2">
                          <Select
                            value={newCompParentUnitId}
                            onValueChange={(value) => {
                              setNewCompParentUnitId(value ?? "");
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select parent unit (component-room)..." />
                            </SelectTrigger>

                            <SelectContent>
                              {roomDetail?.physicalRooms
                                ?.filter(
                                  (u: any) =>
                                    u.inventory_kind === "component-room",
                                )
                                .map((u: any) => (
                                  <SelectItem key={u.id} value={u.id}>
                                    {u.name} ({u.id})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          <Select
                            value={newCompChildUnitId}
                            onValueChange={(value) => {
                              setNewCompChildUnitId(value ?? "");
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select child unit (property-wide)..." />
                            </SelectTrigger>

                            <SelectContent>
                              {(
                                (roomDetail?.propertyRooms?.length
                                  ? roomDetail.propertyRooms
                                  : lookups?.physicalRooms?.length
                                    ? lookups.physicalRooms
                                    : roomDetail?.physicalRooms || []) as any[]
                              )
                                ?.filter(
                                  (u: any) => u.id !== newCompParentUnitId,
                                )
                                .map((u: any) => (
                                  <SelectItem key={u.id} value={u.id}>
                                    {u.name} ({u.id})
                                    {u.room_type_name
                                      ? ` — ${u.room_type_name}`
                                      : ""}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            type="button"
                            onClick={handleAddComponent}
                            disabled={!canEdit}
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" /> Add Component
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </TabsContent>

                  {/* 2. PHOTOS TAB */}
                  <TabsContent value="photos" className="space-y-6 pt-2">
                    <PhotoHotspotTaggingLayout
                      photos={hotspotPhotos}
                      eligibleAmenities={eligibleHotspotAmenities}
                      galleryTitle="Room photos"
                      galleryDescription="Manage images and their visual features."
                      onSavePhoto={(updated) => {
                        const nextPhotos = photosList.map((photo, idx) => {
                          const id = String(
                            photo.placementId ||
                              photo.id ||
                              photo.mediaAssetId ||
                              `photo-${idx}`,
                          );
                          if (id !== updated.id) return photo;
                          return {
                            ...photo,
                            altText: updated.altText,
                            hotspots: updated.pins.map((pin, pIdx) => ({
                              ...pin,
                              amenityId: resolveAmenityIdByName(
                                pin.amenityName,
                              ),
                              displayOrder: pIdx,
                            })),
                          };
                        });
                        setPhotosList(nextPhotos);
                        void handleSavePhotos(nextPhotos);
                      }}
                      onNotice={(message) =>
                        setFeedback({ tone: "success", message })
                      }
                    />

                    <div className="flex items-center justify-between border-t border-border pt-4">
                      <div>
                        <h3 className="text-sm font-semibold tracking-tight text-foreground">
                          Gallery Photo Placements
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Organize photos, adjust captions and alt text, and
                          toggle guest exclusion.
                        </p>
                      </div>
                      <Button
                        onClick={() => void handleSavePhotos()}
                        disabled={saving || !canEdit}
                        size="sm"
                      >
                        {saving ? "Saving..." : "Save Gallery Order"}
                      </Button>
                    </div>

                    {/* Add Placement Quick Form & Media Asset Picker */}
                    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/20 p-3">
                      <MediaAssetPicker
                        api={api}
                        locationId={
                          selectedRoom?.location_id || currentProperty?.id
                        }
                        kind="image"
                        title="Select Photo from Media Library"
                        showPlacementOverrides={false}
                        disabled={!canEdit}
                        onSelect={(asset, overrides) => {
                          setPhotosList((prev) => [
                            ...prev,
                            {
                              placementId: `temp-${Date.now()}`,
                              mediaAssetId: asset.id || asset.mediaId,
                              displayOrder: prev.length + 1,
                              excluded: false,
                              caption:
                                overrides?.captionOverride ||
                                asset.caption ||
                                "",
                              altText:
                                overrides?.altTextOverride ||
                                asset.altText ||
                                "",
                              filename:
                                asset.filename ||
                                asset.originalFilename ||
                                asset.id,
                              sourceUrl: asset.sourceUrl || null,
                            },
                          ]);
                          setFeedback({
                            tone: "success",
                            message: `Added photo from Media Library (${asset.originalFilename || asset.filename || asset.id}).`,
                          });
                        }}
                        trigger={
                          <Button
                            size="sm"
                            variant="secondary"
                            type="button"
                            disabled={!canEdit}
                          >
                            <Image className="mr-1 h-3.5 w-3.5" /> Select from
                            Media Library
                          </Button>
                        }
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          or enter ID:
                        </span>
                        <Input
                          type="text"
                          placeholder="Media Asset ID..."
                          value={newPhotoAssetId}
                          onChange={(e) => setNewPhotoAssetId(e.target.value)}
                          className="w-48"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={handleAddPhotoPlacement}
                          disabled={!canEdit}
                        >
                          <Plus className="mr-1 h-3.5 w-3.5" /> Add ID
                        </Button>
                      </div>
                    </div>

                    {/* Photos List */}
                    <div className="space-y-3">
                      {photosList.length === 0 ? (
                        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                          No gallery photos placed yet.
                        </div>
                      ) : (
                        photosList.map((photo, idx) => (
                          <div
                            key={photo.placementId || idx}
                            className="flex flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-5 text-center font-mono text-xs font-bold text-muted-foreground">
                                {idx + 1}
                              </span>
                              <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-muted/60">
                                {photo.sourceUrl ? (
                                  <SmartImage
                                    src={photo.sourceUrl}
                                    alt={photo.altText || photo.filename}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Image className="h-5 w-5 text-muted-foreground" />
                                )}
                              </div>
                              <div>
                                <p className="max-w-xs truncate text-xs font-semibold text-foreground">
                                  {photo.filename || photo.mediaAssetId}
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                                    <input
                                      type="checkbox"
                                      checked={!!photo.excluded}
                                      onChange={(e) => {
                                        const checked = e.target.checked;
                                        setPhotosList((prev) =>
                                          prev.map((p, i) =>
                                            i === idx
                                              ? { ...p, excluded: checked }
                                              : p,
                                          ),
                                        );
                                      }}
                                    />
                                    <span>Exclude from Guest Gallery</span>
                                  </label>
                                </div>
                              </div>
                            </div>

                            <div className="flex w-full flex-col items-end gap-2 sm:w-auto sm:flex-row sm:items-center">
                              <div className="flex w-full flex-col gap-1 sm:w-auto">
                                <Input
                                  type="text"
                                  placeholder="Alt text"
                                  value={photo.altText || ""}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setPhotosList((prev) =>
                                      prev.map((p, i) =>
                                        i === idx ? { ...p, altText: val } : p,
                                      ),
                                    );
                                  }}
                                  className="w-36"
                                />
                                <Input
                                  type="text"
                                  placeholder="Caption override"
                                  value={photo.caption || ""}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setPhotosList((prev) =>
                                      prev.map((p, i) =>
                                        i === idx ? { ...p, caption: val } : p,
                                      ),
                                    );
                                  }}
                                  className="w-36"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  size="icon"
                                  variant="outline"
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMovePhoto(idx, "up")}
                                  aria-label="Move photo up"
                                >
                                  ↑
                                </Button>
                                <Button
                                  size="icon"
                                  variant="outline"
                                  type="button"
                                  disabled={idx === photosList.length - 1}
                                  onClick={() => handleMovePhoto(idx, "down")}
                                  aria-label="Move photo down"
                                >
                                  ↓
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  type="button"
                                  onClick={() =>
                                    handleRemovePhotoPlacement(idx)
                                  }
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </TabsContent>

                  {/* 3. AMENITIES TAB */}
                  <TabsContent value="amenities" className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold tracking-tight text-foreground">
                          Assigned Room Amenities
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Assign canonical amenities and customize display
                          order.
                        </p>
                      </div>
                      <Button
                        onClick={handleSaveAmenities}
                        disabled={saving || !canEdit}
                        size="sm"
                      >
                        {saving ? "Saving..." : "Save Amenities"}
                      </Button>
                    </div>

                    {/* Amenities List */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {amenitiesList.length === 0 ? (
                        <div className="col-span-2 rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                          No amenities assigned to this room yet.
                        </div>
                      ) : (
                        amenitiesList.map((amenity, idx) => (
                          <div
                            key={amenity.amenityId || idx}
                            className="flex flex-col items-start justify-between gap-3 rounded-lg border border-border bg-card p-3 text-xs sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`font-semibold ${
                                    amenity.excluded
                                      ? "text-muted-foreground line-through"
                                      : "text-foreground"
                                  }`}
                                >
                                  {amenity.name}
                                </span>
                                <span className="capitalize text-muted-foreground">
                                  ({amenity.category})
                                </span>
                                {amenity.autoIncluded && (
                                  <span className="text-[10px] font-semibold uppercase text-primary">
                                    Auto-included
                                  </span>
                                )}
                                {amenity.excluded && (
                                  <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-destructive">
                                    Excluded
                                  </span>
                                )}
                              </div>
                              <div className="mt-1">
                                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                                  <input
                                    type="checkbox"
                                    checked={!!amenity.excluded}
                                    onChange={() =>
                                      handleToggleAmenityExcluded(idx)
                                    }
                                    disabled={!canEdit}
                                    className="h-3.5 w-3.5 rounded border-input text-primary focus:ring-primary"
                                  />
                                  <span>Exclude from room</span>
                                </label>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="outline"
                                type="button"
                                disabled={idx === 0 || !canEdit}
                                onClick={() => handleMoveAmenity(idx, "up")}
                                aria-label="Move amenity up"
                              >
                                ↑
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                type="button"
                                disabled={
                                  idx === amenitiesList.length - 1 || !canEdit
                                }
                                onClick={() => handleMoveAmenity(idx, "down")}
                                aria-label="Move amenity down"
                              >
                                ↓
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                type="button"
                                disabled={!canEdit}
                                onClick={() => handleRemoveAmenity(idx)}
                                aria-label="Remove amenity"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                      <Card>
                        <CardHeader className="pb-3">
                          <h4 className="font-heading text-base">
                            Available Amenities
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Search the canonical amenity catalog and add
                            amenities to this room.
                          </p>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Input
                            type="search"
                            placeholder="Search amenities..."
                            value={amenitySearch}
                            onChange={(e) => setAmenitySearch(e.target.value)}
                          />
                          <Select
                            value={selectedAmenityIdToAdd}
                            onValueChange={(value) => {
                              setSelectedAmenityIdToAdd(value ?? "");
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select an amenity..." />
                            </SelectTrigger>

                            <SelectContent>
                              {lookups?.amenities
                                .filter(
                                  (a) =>
                                    !amenitySearch.trim() ||
                                    `${a.name} ${a.category}`
                                      .toLowerCase()
                                      .includes(
                                        amenitySearch.trim().toLowerCase(),
                                      ),
                                )
                                .filter(
                                  (a) =>
                                    !amenitiesList.some(
                                      (item) => item.amenityId === a.id,
                                    ),
                                )
                                .map((a) => (
                                  <SelectItem key={a.id} value={a.id}>
                                    {a.name} ({a.category})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="secondary"
                            type="button"
                            onClick={handleAddAmenity}
                            disabled={!canEdit || !selectedAmenityIdToAdd}
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" /> Add Amenity
                          </Button>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader className="pb-3">
                          <h4 className="font-heading text-base">
                            Guest Visibility Rules
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Visibility follows the assigned order and room-level
                            exclusions.
                          </p>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <span>Visible assigned amenities</span>
                            <strong>
                              {
                                amenitiesList.filter((item) => !item.excluded)
                                  .length
                              }
                            </strong>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span>Hidden by room exclusion</span>
                            <strong>
                              {
                                amenitiesList.filter((item) => item.excluded)
                                  .length
                              }
                            </strong>
                          </div>
                          <p className="pt-2 text-xs text-muted-foreground">
                            Use the exclusion control on an assigned amenity
                            card to hide it from this room without removing the
                            canonical amenity.
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  {/* 4. POLICIES TAB */}
                  <TabsContent value="policies" className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold tracking-tight text-foreground">
                          Room Policies &amp; House Rules
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Standard property policies and specific room
                          conditions.
                        </p>
                      </div>
                      <Button
                        onClick={handleSavePolicies}
                        disabled={saving || !canEdit}
                        size="sm"
                      >
                        {saving ? "Saving..." : "Save Policies"}
                      </Button>
                    </div>

                    {/* Add Policy Form */}
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 p-3">
                      <Select
                        value={selectedPolicyIdToAdd}
                        onValueChange={(value) => {
                          setSelectedPolicyIdToAdd(value ?? "");
                        }}
                      >
                        <SelectTrigger className="max-w-xs">
                          <SelectValue placeholder="Select a policy to assign..." />
                        </SelectTrigger>

                        <SelectContent>
                          {lookups?.policies.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} ({p.policy_type || p.type_id})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="secondary"
                        type="button"
                        onClick={handleAddPolicy}
                        disabled={!canEdit}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" /> Add Policy
                      </Button>
                    </div>

                    {/* Policies List */}
                    <div className="space-y-2">
                      {policiesList.length === 0 ? (
                        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                          No policies assigned to this room yet.
                        </div>
                      ) : (
                        policiesList.map((pol, idx) => (
                          <div
                            key={pol.policyId || idx}
                            className="flex items-center justify-between rounded-lg border border-border bg-card p-3 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-foreground">
                                {pol.name}
                              </span>
                              {(pol.policyType || pol.type_id) && (
                                <span className="ml-2 capitalize text-muted-foreground">
                                  ({pol.policyType || pol.type_id})
                                </span>
                              )}
                              {(pol.description || pol.short_description) && (
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  {pol.description || pol.short_description}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                size="icon"
                                variant="outline"
                                type="button"
                                disabled={idx === 0 || !canEdit}
                                onClick={() => handleMovePolicy(idx, "up")}
                                aria-label="Move policy up"
                              >
                                ↑
                              </Button>
                              <Button
                                size="icon"
                                variant="outline"
                                type="button"
                                disabled={
                                  idx === policiesList.length - 1 || !canEdit
                                }
                                onClick={() => handleMovePolicy(idx, "down")}
                                aria-label="Move policy down"
                              >
                                ↓
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                type="button"
                                disabled={!canEdit}
                                onClick={() => handleRemovePolicy(idx)}
                                aria-label="Remove policy"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </TabsContent>

                  {/* 5. REVIEWS TAB */}
                  <TabsContent value="reviews" className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold tracking-tight text-foreground">
                          Guest Reviews &amp; Social Proof
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Attributed reviews with verified review source
                          associations.
                        </p>
                      </div>
                      <Button
                        onClick={handleOpenAddReview}
                        disabled={!canEdit}
                        size="sm"
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" /> Add Review
                      </Button>
                    </div>

                    {/* Reviews List */}
                    <div className="space-y-3">
                      {reviewsList.length === 0 ? (
                        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                          No reviews added for this room.
                        </div>
                      ) : (
                        reviewsList.map((rev) => (
                          <div
                            key={rev.id}
                            className="space-y-2 rounded-lg border border-border bg-card p-4 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {rev.reviewerName}
                                </span>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-muted-foreground">
                                  {rev.reviewSourceName}
                                </span>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-muted-foreground">
                                  {rev.reviewDate
                                    ? rev.reviewDate.slice(0, 10)
                                    : ""}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditReview(rev)}
                                  className="ml-2 text-primary hover:underline"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReview(rev.id)}
                                  className="ml-1 text-destructive hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <p className="italic text-foreground/90">
                              &ldquo;{rev.quote}&rdquo;
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Review Add/Edit Panel */}
                    {reviewDialogMode && (
                      <Card>
                        <CardHeader className="pb-0">
                          <h4 className="font-heading text-base">
                            {reviewDialogMode === "add"
                              ? "New Guest Review"
                              : "Edit Guest Review"}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Guest review highlighted for this room type.
                          </p>
                        </CardHeader>
                        <CardContent>
                          <form
                            onSubmit={handleSaveReview}
                            className="space-y-4"
                          >
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.6fr)]">
                              <div className="space-y-3">
                                <div>
                                  <label className="mb-1 block text-xs font-medium text-foreground">
                                    Review *
                                  </label>
                                  <Textarea
                                    rows={4}
                                    required
                                    value={reviewForm.quote}
                                    onChange={(e) =>
                                      setReviewForm({
                                        ...reviewForm,
                                        quote: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                      Review Date
                                    </label>
                                    <Input
                                      type="date"
                                      value={reviewForm.reviewDate}
                                      onChange={(e) =>
                                        setReviewForm({
                                          ...reviewForm,
                                          reviewDate: e.target.value,
                                        })
                                      }
                                      className="w-full"
                                    />
                                  </div>
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                      Review URL
                                    </label>
                                    <Input
                                      type="url"
                                      placeholder="https://example.com"
                                      value={reviewForm.reviewUrl}
                                      onChange={(e) =>
                                        setReviewForm({
                                          ...reviewForm,
                                          reviewUrl: e.target.value,
                                        })
                                      }
                                      className="w-full"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="mb-1 block text-xs font-medium text-foreground">
                                    Reviewer Name or Handle *
                                  </label>
                                  <Input
                                    type="text"
                                    required
                                    value={reviewForm.reviewerName}
                                    onChange={(e) =>
                                      setReviewForm({
                                        ...reviewForm,
                                        reviewerName: e.target.value,
                                      })
                                    }
                                    className="w-full"
                                  />
                                </div>
                              </div>

                              <fieldset className="m-0 space-y-2 rounded-md border border-border p-4">
                                <legend className="px-1 text-xs font-semibold text-foreground">
                                  Review Source
                                </legend>
                                {(lookups?.reviewSources?.length
                                  ? lookups.reviewSources
                                  : [
                                      { id: "Google", name: "Google" },
                                      {
                                        id: "Tripadvisor",
                                        name: "Tripadvisor",
                                      },
                                      { id: "Expedia", name: "Expedia" },
                                      { id: "Booking", name: "Booking" },
                                      { id: "Yelp", name: "Yelp" },
                                      { id: "Direct", name: "Direct" },
                                    ]
                                ).map((source) => (
                                  <label
                                    key={source.id}
                                    className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
                                  >
                                    <input
                                      type="radio"
                                      name="room-review-source"
                                      value={source.id}
                                      checked={
                                        reviewForm.reviewSourceId === source.id
                                      }
                                      onChange={(e) =>
                                        setReviewForm({
                                          ...reviewForm,
                                          reviewSourceId: e.target.value,
                                        })
                                      }
                                    />
                                    <span>{source.name}</span>
                                  </label>
                                ))}
                              </fieldset>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                              <StatusBadge
                                label={
                                  reviewForm.status === "published"
                                    ? "Published"
                                    : "Draft"
                                }
                              />
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setReviewPreviewOpen(true)}
                                >
                                  Guest preview
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setReviewDialogMode(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="submit"
                                  size="sm"
                                  disabled={saving}
                                >
                                  {saving ? "Saving..." : "Save Review"}
                                </Button>
                              </div>
                            </div>
                          </form>
                        </CardContent>
                      </Card>
                    )}
                  </TabsContent>

                  {/* 6. MATCHING TAB */}
                  <TabsContent value="matching" className="space-y-6 pt-4">
                    <form onSubmit={handleSaveMatching} className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold tracking-tight text-foreground">
                            Room Matching Profile &amp; Suitability
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Party type scoring, feature highlights, and interest
                            affinities for the match engine.
                          </p>
                        </div>
                        <Button
                          type="submit"
                          disabled={saving || !canEdit}
                          size="sm"
                        >
                          {saving ? "Saving..." : "Save Matching Profile"}
                        </Button>
                      </div>

                      {/* Tagline & Policies */}
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-foreground">
                            Match Tagline
                          </label>
                          <Input
                            type="text"
                            value={matchingProfile.tagline}
                            onChange={(e) =>
                              setMatchingProfile({
                                ...matchingProfile,
                                tagline: e.target.value,
                              })
                            }
                            placeholder="e.g. Perfect for a secluded romantic escape"
                            className="w-full"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-foreground">
                            Dog Policy
                          </label>
                          <Select
                            value={matchingProfile.dogPolicy}
                            onValueChange={(value) => {
                              if (value == null) return;
                              setMatchingProfile({
                                ...matchingProfile,
                                dogPolicy: value,
                              });
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select dog policy..." />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="allowed">Allowed</SelectItem>
                              <SelectItem value="notAllowed">
                                Not Allowed
                              </SelectItem>
                              <SelectItem value="unknown">Unknown</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-foreground">
                            Age Policy
                          </label>
                          <Select
                            value={matchingProfile.agePolicy}
                            onValueChange={(value) => {
                              if (value == null) return;
                              setMatchingProfile({
                                ...matchingProfile,
                                agePolicy: value,
                              });
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select age policy..." />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="adultsOnly21">
                                Adults Only (21+)
                              </SelectItem>
                              <SelectItem value="adult21Required">
                                Adult (21+) Required
                              </SelectItem>
                              <SelectItem value="none">None</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Party Scores (0-5) */}
                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                          Party Type Suitability Scores (0 - 5)
                        </h4>
                        <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                          <div>
                            <label className="mb-1 block font-medium">
                              Partner / Couple
                            </label>
                            <Input
                              type="number"
                              min={0}
                              max={5}
                              value={partyScores.partner}
                              onChange={(e) =>
                                setPartyScores({
                                  ...partyScores,
                                  partner: Number(e.target.value),
                                })
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-medium">
                              Friends / Group
                            </label>
                            <Input
                              type="number"
                              min={0}
                              max={5}
                              value={partyScores.friends}
                              onChange={(e) =>
                                setPartyScores({
                                  ...partyScores,
                                  friends: Number(e.target.value),
                                })
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-medium">
                              Family
                            </label>
                            <Input
                              type="number"
                              min={0}
                              max={5}
                              value={partyScores.family}
                              onChange={(e) =>
                                setPartyScores({
                                  ...partyScores,
                                  family: Number(e.target.value),
                                })
                              }
                              className="w-full"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-medium">
                              Solo Traveler
                            </label>
                            <Input
                              type="number"
                              min={0}
                              max={5}
                              value={partyScores.solo}
                              onChange={(e) =>
                                setPartyScores({
                                  ...partyScores,
                                  solo: Number(e.target.value),
                                })
                              }
                              className="w-full"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 10 Verified Feature Toggles */}
                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                          10 Verified Feature Attributes
                        </h4>
                        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 md:grid-cols-3">
                          {(
                            [
                              ["indoorTub", "Indoor Soaking Tub"],
                              ["outdoorSoak", "Outdoor Soaking Tub / Shower"],
                              ["privateDeck", "Private Deck / Porch"],
                              ["scenicView", "Scenic Mountain / Nature View"],
                              ["ownPlace", "Entire Cabin / Own Place"],
                              ["simpleCozy", "Simple & Cozy Room"],
                              ["heatedFloors", "Radiant Heated Floors"],
                              ["fireplace", "Working Fireplace / Stove"],
                              ["fullKitchen", "Full Kitchen / Kitchenette"],
                              ["separateLivingRoom", "Separate Living Room"],
                            ] as const
                          ).map(([key, label]) => (
                            <label
                              key={key}
                              className="flex cursor-pointer items-center gap-2 rounded border border-border/60 bg-muted/20 p-2 hover:bg-muted/40"
                            >
                              <input
                                type="checkbox"
                                checked={!!featuresState[key]}
                                onChange={(e) =>
                                  setFeaturesState({
                                    ...featuresState,
                                    [key]: e.target.checked,
                                  })
                                }
                              />
                              <span className="font-medium text-foreground">
                                {label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Interest Scores */}
                      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                          Interest Affinity Scores (0 - 5)
                        </h4>
                        <div className="space-y-3">
                          {interestScoresState.map((item, idx) => (
                            <div
                              key={item.interestId || idx}
                              className="grid grid-cols-1 items-center gap-3 rounded border border-border/50 p-2 text-xs sm:grid-cols-12"
                            >
                              <span className="font-semibold text-foreground sm:col-span-3">
                                {item.name}
                              </span>
                              <div className="sm:col-span-2">
                                <Input
                                  type="number"
                                  min={0}
                                  max={5}
                                  value={item.score}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setInterestScoresState((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, score: val } : it,
                                      ),
                                    );
                                  }}
                                  className="w-full"
                                />
                              </div>
                              <div className="sm:col-span-7">
                                <Input
                                  type="text"
                                  placeholder="Scoring basis or reason..."
                                  value={item.reason || ""}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setInterestScoresState((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, reason: val } : it,
                                      ),
                                    );
                                  }}
                                  className="w-full"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </form>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          )}
            </div>
          </ItemLayout>
        </PageLayout>
      )}

      {/* Room Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {detailsForm.full_name || detailsForm.name || "Room preview"}
            </DialogTitle>
            {detailsForm.benefit_statement ? (
              <DialogDescription>
                {detailsForm.benefit_statement}
              </DialogDescription>
            ) : null}
          </DialogHeader>
          <div className="space-y-3 text-sm text-foreground">
            {detailsForm.short_description ? (
              <p>{detailsForm.short_description}</p>
            ) : null}
            {detailsForm.long_description ? (
              <p className="text-muted-foreground">
                {detailsForm.long_description}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreviewOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Guest Review Preview Dialog */}
      <Dialog open={reviewPreviewOpen} onOpenChange={setReviewPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Guest review preview</DialogTitle>
            <DialogDescription>
              Draft preview · {selectedRoom?.name || "Room"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <blockquote className="border-l-2 border-border pl-3 italic text-foreground">
              {reviewForm.quote || "No review content"}
            </blockquote>
            <p className="text-xs text-muted-foreground">
              {[
                reviewForm.reviewerName,
                lookups?.reviewSources.find(
                  (s) => s.id === reviewForm.reviewSourceId,
                )?.name || reviewForm.reviewSourceId,
                reviewForm.reviewDate,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReviewPreviewOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
