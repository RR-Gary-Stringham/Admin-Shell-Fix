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

Retrieve the content definitions associated with the selected group using the following relationship: `sys_app_copy_groups.id` = `sys_app_copy.group_id` Group the returned records by their unique `subgroup` values. Each unique subgroup represents one repeating card within the ItemLayout.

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

The `default_text` should populate the `placeholder` prop on text inputs and textareas. The `value` prop should reflect the saved content override. Placeholder text should remain visible when no override exists from `sys_app_copy.default_text `and should not be automatically persisted as a custom value. All controls should display their configured label and tooltip. Text controls should respect the configured character limit and display a live character counter when a limit exists.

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
