# Wordsmith — Dynamic Frontend Rendering & Data Mapping

Component: ItemCopyAssetEditor.tsx

Let's confirm how the Wordsmith interface should dynamically render its layouts, cards, form controls and content bindings.

### 1. Main Layout — Group Cards

The main layout should render one card for each record in `sys_app_copy_groups`. The number of records determines the number of cards displayed. Cards should be ordered by `sort_order`.

| Component prop | Database source |
|---|---|
| Card key | `sys_app_copy_groups.id` |
| Card heading | `sys_app_copy_groups.name` |
| Card description | `sys_app_copy_groups.description` |

When a user selects a card, navigate to the ItemLayout using the selected group ID.

---

### 2. ItemLayout — Repeating Subgroup Cards

Retrieve the content definitions associated with the selected group using the following relationship: `sys_app_copy_groups.id` = `sys_app_copy.group_id`. Group the returned records by their unique `subgroup` values. Each unique subgroup represents one repeating card within the ItemLayout.

| Component prop | Database source |
|---|---|
| Card heading | `sys_app_copy.subgroup` |
| Card description | `sys_app_copy.subgroup_description` |
| Card fields | All content definitions belonging to the subgroup |

For example, the Feature Section group returns three unique subgroups:

- Feature Section 1
- Feature Section 2
- Feature Section 3

This produces three repeating cards within the ItemLayout.

---

### 3. Dynamic Form Fields

Within each subgroup, render one form control for each associated content definition. The number of definitions determines the number of fields. The `content_slot` identifies the corresponding component prop, while `value_type` determines the appropriate editor.

| Field attribute | Database source |
|---|---|
| Unique field identifier | `copy_key` |
| Field label | `portal_name` |
| Tooltip / help text | `description` |
| Component content binding | `content_slot` |
| Editor type | `value_type` |
| Character limit | `max_characters` |
| Field display order | `sort_order` |

For the Feature Section example, each subgroup contains the following content slots:

| Content slot | Form control | Component prop |
|---|---|---|
| `headline` | Text input | Headline |
| `body` | Textarea | Paragraph |
| `icon` | Icon upload / existing icon selector | Icon |

Additional content slots, such as `subheadline`, should render when defined.

**Content Map**:

| Field attribute     | Database source               |
| ------------------- | ----------------------------- |
| Field label         | `sys_app_copy.portal_name`    |
| Tooltip / help text | `sys_app_copy.description`    |
| Placeholder text    | `sys_app_copy.default_text`   |
| Character limit     | `sys_app_copy.max_characters` |

The `default_text` should populate the `placeholder` prop on text inputs and textareas. The `value` prop should reflect the saved content override. Placeholder text should remain visible when no override exists from `sys_app_copy.default_text` and should not be automatically persisted as a custom value. All controls should display their configured label and tooltip. Text controls should respect the configured character limit and display a live character counter when a limit exists.

---

### 4. Component Content Binding

Use `content_slot` to map each resolved content value to the corresponding prop on the guest-facing component. The frontend should not infer content placement from field labels, copy keys or subgroup names. The group structure, subgroup structure, field definitions and component bindings must remain data-driven rather than hardcoded.

---

### 5. Persistence & Property Scope

The `sys_app_copy_groups` and `sys_app_copy` tables provide the system-owned definitions and default content. These are not modified when a tenant edits content.

Content overrides are persisted through the canonical API to:

| Scope | Write-back destination |
|---|---|
| Tenant-level override | `app_copy` |
| Property-level override | `app_copy_locations` |

Use `is_global` to determine whether a content definition supports property-level overrides. Where property overrides are supported, use the selected `location_id` to identify the property.

Content should resolve in the following order:

1. Property-specific override, where supported.
2. Tenant-level override.
3. System-defined default.

Each field must retain its original `copy_key` throughout rendering, editing and persistence. After saving, refresh the resolved content through the API to ensure the interface reflects the persisted values.

---

### 6. API Integration

The frontend must consume the canonical `/api/admin/app-copy` API contract rather than querying the database directly. The API is responsible for resolving content values, enforcing character limits, validating tenant and property scope, and persisting overrides. The frontend is responsible for dynamically rendering the returned definitions, selecting the appropriate form controls and binding resolved content to component props.


---

### 7. Existing Content Retrieval — Database to API

When the Main Layout loads, request `GET /api/admin/app-copy`. Use the returned `groups` catalog to render the group cards, including groups with no definitions. When a group is selected, filter the returned `definitions` by `groupId` matching the selected group ID. When a property is selected, request `GET /api/admin/app-copy?location=<location_id>` again. The API must authorize the requested property and derive the tenant from the authenticated session, not from an editable frontend value.

The API must start with the system definitions, not the override tables. Overrides are sparse: a missing override must never cause a definition, subgroup or field to disappear.

| Relationship | Purpose |
|---|---|
| `sys_app_copy_groups.id = sys_app_copy.group_id` | Identify the parent catalog group. |
| `app_copy.copy_key = sys_app_copy.copy_key` | Associate a tenant override with its definition. |
| `app_copy.tenant_id = authenticated tenant ID` | Restrict tenant overrides to the current tenant. |
| `app_copy_locations.copy_id = app_copy.id` | Associate a property override with its tenant-level parent record. |
| `app_copy_locations.tenant_id = app_copy.tenant_id` | Preserve tenant isolation. |
| `app_copy_locations.location_id = selected location ID` | Retrieve only the selected property's override. |

Use left-join semantics or equivalent independent lookups so that every system definition is returned regardless of whether either override exists. Apply property lookup only when `is_global = 0`. A tenant parent row may exist solely to support property overrides; its existence does not mean that a tenant text or icon override is present.

The API should return the definition metadata, raw saved overrides at each scope, and the effective resolved content separately. The frontend must not reconstruct database joins or query D1 directly.

### 8. Input Hydration — API to Adapter to ItemCopyAssetEditor

The adapter receives the canonical API response and converts each definition into the reusable editor's field props. Group and subgroup identity determine where the field appears; `copyKey` identifies the record to edit; `contentSlot` determines the component prop to bind. None of these identifiers should be inferred from the visible field label.

| Editor prop / state | API source | Database origin |
|---|---|---|
| Field ID | `copyKey` | `sys_app_copy.copy_key` |
| Label | `portalName` | `sys_app_copy.portal_name` |
| Tooltip | `description` | `sys_app_copy.description` |
| Placeholder | `defaultText` | `sys_app_copy.default_text` |
| Tenant saved text | `tenantOverride.text` | `app_copy.custom_text` |
| Property saved text | `propertyOverride.text` | `app_copy_locations.custom_text` |
| Tenant selected icon ID | `tenantOverride.iconId` | `app_copy.icon_id` |
| Property selected icon ID | `propertyOverride.iconId` | `app_copy_locations.icon_id` |
| Default icon preview | `defaultIconPath` | `sys_app_copy.default_icon_path` |
| Effective text | `effectiveText` | Resolved by the API |
| Effective icon | `effectiveIconId`, `effectiveIconPath` | Resolved by the API |
| Effective source | `source` | `system`, `tenant` or `property` |
| Maximum characters | `maxCharacters` | `sys_app_copy.max_characters` |
| Property eligibility | `isGlobal` | `sys_app_copy.is_global` |

#### 8.1 Text inputs and textareas

On initial load, populate the controlled input's `value` with the saved text for the editing scope. For tenant editing, use `tenantOverride.text`; for property editing, use `propertyOverride.text`. If that scope has no saved text, initialize the input to an empty string. Always set `placeholder` to `defaultText`, independently of the input value.

Preserve the distinction between a null or absent override and an explicitly saved empty string. Both may display an empty input, but the latter is a deliberate saved value and must retain its override status. Use null-aware checks rather than truthiness. A parent row with null text and null icon does not constitute a saved override. An explicit empty text override should resolve as empty, not fall through to an inherited value; the API and effective database views must agree on this behavior.

Display inherited or effective content separately from the editable input, together with its source. Do not copy inherited text into the property input or system defaults into the tenant input. For a tenant-only preview, resolve tenant override then system default; do not display a selected property's effective value as the tenant's effective content.

The live character counter measures the current editable value, not the placeholder or inherited text. Read limits from metadata. Policy Language must remain single-line and use the approved 75-character limit; the API must enforce the same limit. A null limit means no field-specific limit, subject to the API's general text bound.

#### 8.2 Worked example — existing text

For `feature_section.headline_1`, assume the following illustrative records:

| Source | Value |
|---|---|
| System default | Disappear for a While |
| Tenant override | Escape the Everyday |
| Catskills override | Get Lost in the Mountains |
| Denver override | No saved record |

| Editing scope | Input value | Placeholder | Effective content | Source |
|---|---|---|---|---|
| Tenant | Escape the Everyday | Disappear for a While | Escape the Everyday | Tenant |
| Catskills | Get Lost in the Mountains | Disappear for a While | Get Lost in the Mountains | Property |
| Denver | Empty input | Disappear for a While | Escape the Everyday | Tenant |
| Property with explicitly saved empty text | Empty input | Disappear for a While | Empty text | Property |

The Denver input must remain empty even though the guest-facing component displays the tenant's saved headline. Opening the editor must not create an override.

#### 8.3 Existing icons

For an icon definition, initialize the icon selector with the saved `iconId` for the editing scope. Resolve its preview using the authorized icon registry or API-provided asset URL. Do not use a filename or URL as the persisted icon identity.

If no icon override exists at that scope, leave the override selector unselected and display the effective inherited icon separately. If neither scope has an override, use the system `defaultIconPath` for the effective preview. Selecting or uploading an icon updates the editable icon ID only after the registry returns a valid ID. Save that ID through the canonical content API. Tenant-level icon selections must be valid for tenant scope; property selections must be available to the selected property. A missing or inaccessible saved icon should be shown as unavailable rather than silently replaced or persisted as a default.

### 9. Editing State, Property Changes and Write-back

Keep saved server state, editable draft state and effective resolved content separate. Initialize draft state only after the response for the active tenant/property has loaded. Use the tenant, selected property (or tenant-only scope), and `copyKey` as the field's editing identity. Do not use the saved text alone as a state key: two properties may have identical saved values but must not share drafts.

When changing properties, resolve any unsaved edits through an explicit discard or save decision before switching. Disable writes while the new scope loads. Ignore stale responses from earlier requests and hydrate from the response whose selected location matches the current selection. A failed load must not leave the previous property's values editable under the new property name. Preserve unrelated unsaved drafts during a same-scope refresh, or explicitly resolve them before replacing them.

Persist through `PUT /api/admin/app-copy/{copyKey}`, with the copy key URL-encoded. The API identifies the authenticated tenant and validates the requested scope, definition, value type, character limit and property authorization.

| Operation | Request body fields |
|---|---|
| Save tenant text | `scope: tenant`, `text: current draft` |
| Save property text | `scope: property`, `locationId`, `text: current draft` |
| Save tenant icon | `scope: tenant`, `iconId: selected ID` |
| Save property icon | `scope: property`, `locationId`, `iconId: selected ID` |
| Clear tenant override | `scope: tenant`, `inherit: true` |
| Clear property override | `scope: property`, `locationId`, `inherit: true` |

Saving an explicitly empty text value and clearing an override are distinct operations. Clearing a property override restores tenant/system inheritance. Clearing a tenant override restores the system default for tenant scope without deleting existing property overrides. Preserve the parent identity row where required by property records. Do not submit untouched placeholder values or automatically create overrides for every field when saving a card.

After a successful mutation, fetch the canonical GET response again for the same scope. Rehydrate the affected saved value and effective preview from that response. A cleared override should return an empty input and the correct inherited effective value. Only report persisted success after read-back confirms the intended result; if the write succeeds but refresh fails, distinguish that condition from a verified save. On rejected writes, retain the user's draft and show the API error.

### 10. Component Binding and Acceptance Evidence

For each subgroup, the adapter should supply both the editor field definitions and the named content props derived from `contentSlot`. For example, a Feature Section card receives its resolved headline, paragraph (from `body`) and icon. The consuming guest-facing component must actually use these props; rendering slot names as labels or HTML data attributes alone is not content binding. The reusable editor must not contain Wordsmith-specific copy-key parsing. New supported slots and subgroups should flow through the metadata contract without hardcoded record identities.

Before declaring this integration complete, verify the actual Admin Portal route and its canonical API request path against a migrated database. Use authorized test data and independently inspect persisted rows, then reload the interface. Required acceptance cases:

- Empty override tables: all catalog groups, subgroups and fields render with system placeholders and effective defaults.
- Existing tenant and property text: inputs hydrate with the correct saved values and the effective source is accurate.
- Existing icon overrides: selected registry IDs and effective previews reload correctly.
- Inheritance: absent override, null parent value and explicitly saved empty text remain distinguishable; clearing either scope preserves the other scope's data.
- Property switching: identical saved values and an unsaved draft cannot cause a cross-property write; stale responses cannot replace current data.
- Character limits: the approved 75-character Policy Language value persists, 76 characters are rejected, and rejected writes do not alter saved content.
- Metadata change: a new subgroup and a supported content slot render and bind correctly without copy-key parsing.
- Global definitions: property override controls are unavailable and unauthorized property writes are rejected.
- Local/production parity: catalog metadata, API response shape, effective resolution and persistence behavior agree. Production checks should use read-only verification unless a mutation is authorized.

The acceptance chain is **database → API → adapter → ItemCopyAssetEditor → write → database → reload → effective component content**. A successful HTTP response or a rendered form alone does not demonstrate that existing content was fetched, bound and persisted correctly.
