# Bycme System Design

## 1. Features & Subfeatures

### `feat001`: Landing Page
* **Top Status Bar**:
  * Fixed 44px frosted header with brand title (`🚲 Bycme`).
  * Theme mode toggle cycling through `system` ➔ `light` ➔ `dark` with local persistence.
  * Live API health dot indicator (`green` = online, `red` = offline, `gray` = connecting).
* **Welcome Screen**:
  * "Welcome by Bycme" hero title, icon, and platform description.
  * Primary action button: "Proceed to App ➔" switching to `/app` workspace view.
  * Navigation breadcrumb and "← Back to Landing Page" button in the `/app` view.
* **Design System**:
  * Teal accent palette (`#0d9488`, `#0f766e`), slate neutral scales, responsive dark mode via CSS variables and `data-theme`.

### `feat002`: Admin User, Auth Schema, and CLI Password Tooling
* **Identity & Credential Management**:
  * Dual-table schema: `persons` and `person_roles`.
  * Multi-role support (`Admin`, `Manager`, `Rider`).
  * Cryptographic password storage using PBKDF2-HMAC-SHA256 (100,000 iterations, 32-byte salt).
* **Modular Seeding**:
  * Directory: `sqlsource/seeds/`.
  * Initial seed slice: `seed-001-admin.sql` configuring `admin@bycme.in` with default password `Admin@Bycme2026`.
* **CLI Administration (`btool`)**:
  * `./btool dbseed [--env <name>] [--dev]`: Sequential execution of `seed-*.sql` slices against D1.
  * `./btool passwd <email> [-p <pwd>] [--env <name>] [--dev]`: Updates password hash and salt for any user directly in D1.
  * `./btool devtest [--suite <name>] [--port <port>]`: Executes automated test suite locally with automated D1 migration, seeding, and emulator management.
  * `./btool cloudtest [--env <name>] [--suite <name>]`: Executes automated positive and negative test suite against remote Cloudflare backend.
* **API Endpoints**:
  * Credential authentication (`/api/auth/login`), profile retrieval (`/api/auth/me`), and user listing (`/api/persons`).

### `fix001`: Fixing Auth Enforcement
* **Bearer Authentication Gate**:
  * Enforced Bearer authorization requirement on `/api/persons` and `/api/auth/me`.
  * Strict 401 Unauthorized for missing/invalid tokens; 403 Forbidden for non-Admin access to person directory.
* **Session & Login Flow**:
  * Frontend login card in Junta Cycle styling supporting credential authentication against `/api/auth/login`.
  * Session token persistence in `localStorage`.
  * Active user status pill and one-click Logout control in `StatusBar`.
  * Protected App workspace gating all downstream views behind valid authenticated sessions.

### `feat003`: City, Building & Parking Hierarchy Management
* **Location Infrastructure**:
  * 3-tier hierarchy: Cities -> Buildings -> Parking Stands.
  * Support for Private (campus/office) and Public (transit/metro) building classifications.
  * Dock capacity configuration on each parking stand.
* **Inline Name & Spelling Editing**:
  * Direct editing and spelling correction for Cities (name, state), Buildings (name, city, type), and Parkings (name, building, capacity).
* **Location Console**:
  * Subtabbed interface in `/app` workspace for managing Cities, Buildings, and Parkings.
  * Inline creation forms and live editable table rows.
* **Modular Seed**:
  * `seed-002-locations.sql` populating test hubs in Pune (Maharashtra), Bengaluru (Karnataka), and Hyderabad (Telangana).

### `feat004`: Inviting Managers to Parking
* **Manager Invitation Flow**:
  * Admin generates invitation to manage a specific parking lot.
  * Role-scoped endpoints (`/api/parkings/{id}/manager-invitations`) preventing collision with future rider invitations.
* **Compact Uniform URL Scheme**:
  * Unpadded base64url-encoded 16-byte UUID tokens (22 alphanumeric characters, e.g. `v7K9Lm3XqP1oZ8wA2bC4dE`).
  * Route: `https://bycme-staging.pages.dev/#/join/mgr/<token>`.
* **Configurable Expiry**:
  * Dropdown duration options (1h, 6h, 12h, 24h default, 3d, 7d).
  * Automatic API-level filtering of expired invitations (`datetime(expires_at) > datetime('now')`).
* **WhatsApp Invitation Sharing**:
  * Pre-formatted WhatsApp text with admin name, parking lot name, city, expiry duration, and link.
  * Single-click clipboard copy with user feedback toast.
* **Modular Seed**:
  * `seed-003-invitations.sql` configuring active sample manager invitation.

### `fix002`: Pre-Approved Manager Invitations (Direct 1-Time Assignment)
* **Pre-Approved vs Standard Mode**:
  * Toggle in `ManagerInviteModal` to mark manager invitations as pre-approved (`is_preapproved = 1`).
  * Pre-approved invitations are single-use tokens granting immediate manager assignment without administrative review; redeemed via atomic status update (`UPDATE ... WHERE id = ? AND status = 'active'`) with 409 concurrency protection.
  * Standard invitations allow submission of management requests requiring admin approval.
* **Database & Contract Enhancements**:
  * `is_preapproved INTEGER NOT NULL DEFAULT 0` added to `invitations` table via migration `0004_invitation_preapproved.sql`.
  * TypeSpec and TypeScript client models updated with `isPreapproved` flag.
  * Tailored WhatsApp copy reflecting pre-approved status.

### `feat005`: Create Managers & Management Requests
* **Separated Data Architecture**:
  * Dedicated `manager_requests` table tracking application state (`pending`, `approved`, `rejected`) with foreign key to originating invitation.
  * Dedicated `parking_managers` table representing active authorized parking managers.
* **Unified Invitation & Auth Flow**:
  * Public lookup endpoint (`/api/invitations/{token}`) rendering invitation details without prior authentication.
  * Single unified authentication card supporting both login for existing users and inline registration (`/api/auth/register`) for new applicants.
  * Pre-approved invitation acceptance immediately assigns the `Manager` role and records active manager binding, marking token as `used`.
  * Standard invitation submission generates a `pending` request, displaying existing application status to prevent duplicates.
* **Admin Management Console ("Requests" Tab)**:
  * Admin workspace tab for reviewing all manager requests across parkings.
  * Single-click Approve (marks request `approved`, grants `Manager` role, binds to `parking_managers`) and Reject (marks request `rejected`) guarded by atomic `status = 'pending'` conditional updates to prevent concurrent race overwrites.

### `fix003`: Admin Invitations Console & Parking Context
* **Parking Station Context on Modal List**:
  * Explicit parking name, building, and city tags on every invitation card in `ManagerInviteModal`.
  * In-situ "Expire" button to immediately revoke specific links directly from the modal.
* **Global Admin Invitations Console ("Invitations" Tab)**:
  * Dedicated tab in Admin workspace aggregating invitations across all parking stations.
  * Multi-status filtering (`Active`, `Used`, `Revoked`, `All`).
  * Instant clipboard copy of WhatsApp message template and single-click link revocation.
* **API Endpoints**:
  * `GET /api/admin/invitations`: Lists invitations across all stations with joined location data.
  * `POST /api/admin/invitations/{id}/revoke`: Immediately marks invitation as `revoked`.

### `feat006`: Manager Workspace & Cycle Inventory Management
* **Workspace Role Navigation**:
  * Top-level role workspace selector in `/app`: `👔 Manager Workspace` (for Manager and Admin roles) and `🛡️ Admin Console` (for Admin role).
* **Cycle Inventory & Operational State (Junta Cycle Standard)**:
  * Cycles cataloged by immutable public identifier (`public_cycle_id`, e.g. `ABC-001`), manufacturer brand (`company`), model, frame colour, and condition (`Working`, `Puncture`, `Broken`).
  * Physical combination lock code (`lock_code`) openly displayed and editable by Manager.
* **Uniform Compact QR Token & URL**:
  * Scannable QR code token (`qr_code`) formatted as compact 22-character base64url UUID token, editable and regenerable by Manager.
  * Standardized compact cycle URL scheme: `https://bycme-staging.pages.dev/#/cycle/<qr_code>`.
* **Dock Utilization & Fleet Monitoring**:
  * Active station dock utilization indicator (current cycle count vs maximum parking capacity).
  * Real-time search across public IDs, brands, models, frame colors, and lock codes.

### `fix004`: Enforce Strict Role Isolation for Workspaces
* **Strict Role Partitioning**:
  * Manager Workspace tab restricted exclusively to users possessing the `Manager` role in `person_roles`.
  * Rider Workspace tab restricted exclusively to users possessing the `Rider` role in `person_roles` (removed disabled generic placeholder).
  * System Administrators without the `Manager` role default to `🛡️ Admin Console` and do not see the Manager Workspace.
  * Backend endpoints (`/api/me/parkings`, `/api/parkings/{id}/cycles`, `/api/cycles/{id}`) strictly enforce `Manager` role requirement and explicit assignment in `parking_managers`.

### `fix005`: Residential Private vs Public Parkings & Manager Restrictions
* **Domain Privacy Semantics**:
  * `Private` classification corresponds to Residential facilities (eligible for Manager assignment).
  * `Public` classification corresponds to Campus, Office, and Transit hubs (strictly ineligible for Managers).
* **Strict Manager Restriction**:
  * `POST /api/parkings/{id}/manager-invitations` rejects invitation creation on public parkings with `400 Bad Request`.
  * `POST /api/invitations/{token}/respond` blocks claiming or requesting management on public parkings.
  * `POST /api/admin/manager-requests/{id}/approve` prevents approval of manager requests for public parkings.
* **UI Controls**:
  * `LocationsAdminView`: Building options explicitly labeled `Private (Residential)` vs `Public (Campus / Office / Transit)`.
  * Parkings table renders `Private (Residential)` or `Public` badge.
  * `🔑 Invite` button rendered strictly for parkings under `Private` residential buildings; public parkings show `No Manager (Public)`.

### `feat007`: Seeded Managers Fleet & Quick-Fill Login Menu
* **Seeded Active Manager Assignments**:
  * Seeded 5 active parking managers assigned to distinct private residential stands (`anita@bycme.in`, `vikram@bycme.in`, `suresh@bycme.in`, `priya@bycme.in`, `rahul@bycme.in`).
  * Expanded cycle fleets stationed at each manager stand (16 total cycles across stands).
* **Hardwired Quick-Fill Dropdown**:
  * Replaced single admin quick-fill button in `LoginForm` with client-side hardwired account selector menu.
  * Instantly populates credentials for System Administrator, all 5 parking managers, and pending applicant without creating API dependencies.

### `fix006`: Cycle Registration Enhancements & Form Validation
* **Auto-Generated Public Cycle ID**:
  * `public_cycle_id` auto-generated sequentially on backend based on station city prefix (`PUN-XXX`, `BLR-XXX`, `HYD-XXX`, `CYC-XXX`) with concurrency retry handling.
  * Public ID control removed from Add Cycle modal; ID assigned exclusively by backend `POST` response.
* **Combobox Metadata Suggestions**:
  * Brand, Model, and Frame Colour inputs provide editable datalist dropdowns populated from existing cycle inventory.
* **Non-Editable QR Code Token**:
  * Manual text editing disabled on QR code token input in both Add and Edit modals (`readOnly`); token regeneration supported via button.
* **Numeric Combination Lock Code**:
  * Strict numbers-only validation enforced on combination lock code input in frontend (`replace(/\D/g, "")`) and backend Worker (`/^\d+$/`).

### `feat008`: Manager Riders Management & Single-Shed Transfer Flow
* **Manager Riders Subtab**:
  * Added subtab navigation in `ManagerWorkspaceView`: `🚲 Cycles Fleet` and `👥 Riders & Access`.
  * Dedicated management interface for private residential parking stands.
* **Rider Invitation Generator**:
  * Managers generate rider invitations scoped to their assigned parking stands.
  * Configurable expiry duration (1h, 6h, 12h, 24h default, 48h, 7d).
  * Pre-approved mode toggle (`is_preapproved = 1`) granting immediate access vs standard mode requiring approval.
  * Formatted WhatsApp message and link generation pointing to `/#/join/rider/<token>`.
  * In-situ revocation of active invitations via `/api/parkings/{id}/rider-invitations/{invitationId}/revoke`.
* **Single-Shed Enforcement & Transfer Flow**:
  * A rider is strictly restricted to belonging to exactly one parking shed at a time via `UNIQUE(person_id)` constraint on `parking_riders`.
  * Invitation landing page (`/#/join/rider/<token>`) detects existing stand assignments.
  * When a rider holding an existing shed assignment responds to an invitation, the system prompts for explicit confirmation (`switch_required` response) to prevent accidental transfers.
  * Confirming the transfer atomically reassigns the rider or flags the pending request with `previous_parking_id` and `is_switch = true`.
* **Manager Review & Approvals**:
  * Managers review pending rider requests with visual badges indicating new rider vs shed transfer.
  * Approving a transfer atomically revokes the rider's previous parking stand membership and enrolls them in the new stand.
  * Rejecting marks the request rejected without altering existing memberships.
  * Both approve and reject operations enforce atomic `status = 'pending'` conditions to prevent concurrent race collisions.
* **Active Riders Directory**:
  * Real-time roster of authorized riders for each parking station.

### `feat009`: Rider Workspace, Cycle Checkout & QR Code Portal
* **Rider Home Stand Workspace**:
  * Dedicated `RiderWorkspaceView` in `/app` accessible to users with `Rider` role.
  * Resolves rider's assigned home parking stand via `GET /api/me/home-parking` and displays stationed cycles fleet.
  * Real-time cycle availability indicator (`● Ready to Ride`, `⏳ In Use`, `✕ Out of Service`).
* **Active Checkout Session & Lock Code Security**:
  * Strict limit of maximum 1 active cycle checkout per rider and single active checkout per cycle enforced via partial unique indexes, with application-level 409 Conflict mapping on concurrent races.
  * Mechanical combination lock code (`lockCode`) is concealed and only revealed to rider upon an active checkout.
  * Active Checkout banner displays large combination lock code (`🔒 <lockCode>`) and 1-click Return action.
  * Cycle return terminates checkout and returns bicycle to home stand inventory.
* **Scan-to-Ride QR Portal (`/#/cycle/<qr_code>`)**:
  * Deep-link portal at `/#/cycle/<qr_code>` handling public camera scans.
  * In-situ Login/Register form for unauthenticated visitors.
  * 5 validation gates before unlocking:
    1. Caller holds authorized `Rider` role.
    2. Cycle belongs to rider's designated home parking stand.
    3. Cycle is in `'Working'` condition (rejects `'Puncture'`, `'Broken'`).
    4. Cycle is not checked out by another resident.
    5. Caller has no other active checkout.
  * Unlocks cycle via `POST /api/cycles/{id}/checkout`, records checkout session, and displays combination code.

### `feat010`: Rider Cycle Damage Reporting on Return
* **Damage & Condition Reporting**:
  * Return action on Rider Workspace and Scan-to-Ride QR Portal prompts user with condition dialog:
    * `Working` ("✓ Working - In good condition") [default]
    * `Puncture` ("⚠️ Puncture - Flat tyre")
    * `Broken` ("❌ Broken - Mechanical issue / chain / brakes")
  * Optional problem notes textarea for describing mechanical failure.
* **Automatic Out-of-Service Isolation**:
  * Returning with condition `Puncture` or `Broken` automatically updates `cycles.status` to that condition.
  * Cycle is immediately taken out of service, preventing checkout by other resident riders.
  * Manager fleet console displays damage status pill and allows manager to repair and reset cycle to `Working`.
* **Checkout Session Audit Log**:
  * `cycle_checkouts` table updated with `return_condition` and `return_notes`.

### `feat011`: Renaming in GUI (Club, Hub, ClubHero, HubHero)
* **Frontend Domain Terminology Alignment**:
  * `Building` renamed across the complete GUI to `Club` (Locations tabs, creation forms, tables, card tags, modals).
  * `Parking` / `Parking Stand` renamed across the complete GUI to `Hub` (Locations tabs, dropdowns, headers, cycle registration modals, transfer dialogs, QR scan portal).
  * `Admin` / `Administrator` renamed across the complete GUI to `ClubHero` (workspace navigation pills, console headers, user directory badges, seed login accounts, invitation attribution).
  * `Manager` renamed across the complete GUI to `HubHero` (workspace selector, hub management view, invitation generator modal, access request tabs, out-of-service repair alerts).
* **Underlying Architecture Stability**:
  * Backend Cloudflare Worker endpoints, database relational schema, and TypeSpec contracts remain strictly unchanged.

### `tech001`: Backend Modularization & Technical Debt Resolution
* **Monolith Decomposition**:
  * Decomposed monolithic 2,566-line `backend/src/index.ts` into small, modular files and single-purpose functions.
  * `backend/src/types.ts`: Environment bindings and authentication data structures.
  * `backend/src/utils/response.ts`: CORS headers and standardized JSON responses.
  * `backend/src/utils/crypto.ts`: PBKDF2 cryptography, password hashing/verification, session token creation/verification.
  * `backend/src/utils/formatters.ts`: Serialization helpers for invitations, cycles, and checkouts.
  * `backend/src/middleware/auth.ts`: Centralized token validation and role resolution.
  * `backend/src/routes/health.ts`: Service heartbeat endpoint (`GET /api/health`).
  * `backend/src/routes/auth.ts`: Authentication and user directory (`/api/auth/*`, `/api/persons`).
  * `backend/src/routes/locations.ts`: City, Building, and Parking hierarchy CRUD endpoints.
  * `backend/src/routes/invitations.ts`: Manager/Rider invitation issuance, lookup, redemption, and admin management.
  * `backend/src/routes/managerRequests.ts`: Manager request submission, listing, approval, and rejection.
  * `backend/src/routes/managerParkings.ts`: Managed parking hubs, rider join requests, and rider directory.
  * `backend/src/routes/cycles.ts`: Cycle fleet CRUD operations and QR code lookup.
  * `backend/src/routes/checkouts.ts`: Active checkout status, home parking resolution, checkout gate checks, and return with damage reporting.
  * `backend/src/index.ts`: Lightweight Worker entry point and sequential route dispatcher.
* **Clarity & Documentation Standards**:
  * Explicit comments on every route handler indicating endpoint handled, HTTP method, authentication requirements, and role permissions.
  * Zero contract drift or database schema changes; 100% behavioral equivalence.

### `feat012`: Person Profile & Personal Details
* **Personal Profile Data Model**:
  * Extended `persons` table with informative profile attributes: `dob` (YYYY-MM-DD), `gender` (`Male`, `Female`, `Other`, `PreferNotToSay`), `mobile`, `comments`, `address`, and emergency contact (`emergency_name`, `emergency_phone1`, `emergency_phone2`).
  * Informative-only design: all attributes nullable with graceful fallbacks.
* **Dynamic Hub Association**:
  * Reuses existing `parking_riders` (primary) and `parking_managers` (fallback) relations to resolve `parkingId` and `parkingName` without column duplication.
* **Self-Service & ClubHero Administration**:
  * `PUT /api/auth/me`: Self-service profile editing for authenticated users (display name, DOB, gender, mobile, address, emergency contact).
  * `PUT /api/persons/{id}`: ClubHero administrative editing for any user record including internal comments.
* **Frontend GUI Integration**:
  * `UserProfileModal`: Clickable user pill in `StatusBar` allows riders, managers, and admins to inspect and update their own details.
  * `AdminEditPersonModal`: User Directory tab in ClubHero console provides inline editing for any user.
  * `ManagerWorkspaceView`: HubHero riders roster displays rider mobile and emergency contact.

### `feat013`: Unique Lock Code Enforcement per Hub
* **Hub-Scoped Lock Code Uniqueness**:
  * Enforced invariant that no two cycles stationed at the same parking stand can share identical combination lock codes.
  * Database level: unique composite index `idx_cycles_parking_lock_code` on `cycles(parking_id, lock_code)`.
  * Backend Worker validation: `POST /api/parkings/{id}/cycles` and `PUT /api/cycles/{id}` verify lock code uniqueness in target hub before insert/update, returning a 400 error if duplicated.
  * Frontend pre-validation: Add and Edit cycle modals in HubHero workspace assert lock code uniqueness against local inventory before submission.

### `feat014`: Password Reset via WhatsApp Links
* **Out-of-Band Password Recovery**:
  * Single-use, time-limited reset links (24-hour expiry) avoiding third-party email delivery infrastructure.
  * WhatsApp direct link format (`https://wa.me/<mobile>?text=<message>`) pre-populated with recipient mobile number and formatted copy.
* **Role-Scoped Reset Permissions**:
  * System Admin (ClubHero): Authorized to generate password reset links for any person in the system via `POST /api/persons/{id}/password-reset`.
  * Parking Manager (HubHero): Authorized to generate password reset links exclusively for persons associated with their managed parking hub(s) (verified against `parking_riders` and `parking_managers`). Cross-hub attempts return 403 Forbidden.
  * Non-managers / Riders / Unauthenticated: Blocked from generating reset links.
* **Public Token Validation & Credential Update**:
  * `GET /api/auth/reset-password/{token}`: Public verification endpoint returning recipient name, email, and validity.
  * `POST /api/auth/reset-password`: Public credential update endpoint hashing new password via PBKDF2-HMAC-SHA256 (100,000 iterations, 32-byte salt) and marking token consumed (`used_at = CURRENT_TIMESTAMP`).
* **Frontend GUI Integration**:
  * `PasswordResetModal`: Modal displayed in ClubHero directory and HubHero riders roster with copyable URL and direct `wa.me` share button.
  * `ResetPasswordLanding`: Public SPA view at `/#/reset-password/<token>` for credential setting and redirection to login.

### `fix007`: Eliminate Client-Side Cycle ID Race Condition
* **Server-Authoritative Public Cycle ID**:
  * Public cycle ID (`public_cycle_id`) generation migrated entirely from client-side estimation to backend API `POST /api/parkings/{id}/cycles`.
  * Removed pre-computed ID field and locked inputs from manager Add Cycle modal; public cycle ID assigned strictly via backend response.
* **Sequential Numbering with Concurrency Retry**:
  * Prefix derived from city name (`PUN-`, `BLR-`, `HYD-`, `CYC-`).
  * Backend calculates sequential integer based on existing IDs (`PREFIX-XXX`).
  * Concurrency collision retry loop (up to 3 attempts) handling simultaneous additions under high traffic.

### `fix008`: Enforce Atomic Redemption for Pre-Approved Invitations
* **Atomic State Transition**:
  * Prevents double-redemption races on single-use pre-approved manager and rider invitation tokens.
  * Atomic status transition `UPDATE invitations SET status = 'used' WHERE id = ? AND status = 'active'` executed prior to role assignment and membership creation.
* **Concurrency Conflict Guard**:
  * Returns HTTP 409 Conflict if token was concurrently claimed or is no longer in `active` state.

### `fix009`: Handle Concurrent Checkout Races and Enforce Atomic Returns
* **Active Checkout Constraint Mapping**:
  * Maps SQLite/D1 partial unique index conflicts (`idx_cycle_checkouts_active_cycle`) cleanly to HTTP 409 Conflict ("This cycle is currently in use by another rider").
  * Ensures duplicate simultaneous checkout attempts receive an explicit 409 error rather than unhandled server failures.
* **Atomic Return State Transition**:
  * `UPDATE cycle_checkouts SET status = 'returned' WHERE id = ? AND status = 'active'` guarded by atomic status condition.
  * Rejects duplicate or replayed return requests with HTTP 400.

### `fix010`: Enforce Atomic Optimistic Locking on Request State Transitions
* **Optimistic Locking Guard**:
  * Conditional `status = 'pending'` check on manager request approval (`POST /api/admin/manager-requests/{id}/approve`) and rejection (`POST /api/admin/manager-requests/{id}/reject`).
  * Conditional `status = 'pending'` check on rider request approval (`POST /api/me/parkings/{id}/rider-requests/{requestId}/approve`) and rejection (`POST /api/me/parkings/{id}/rider-requests/{requestId}/reject`).
* **Concurrency Conflict Guard**:
  * Returns HTTP 409 Conflict if request was concurrently approved, rejected, or modified by another actor.
  * Validates current status returning HTTP 400 if request is already non-pending.

### `feat015`: System Notification & Messaging System
* **Universal Communication Inbox**:
  * Persistent notification inbox accessible to all authenticated users, including roleless users with revoked or pending access.
  * Real-time unread badge counter in header (`💬 Messages (3)`).
  * Tabbed status filters: `All`, `Unread`, `Read` with bulk "Mark All as Read" and individual "Mark as Read" actions.
* **Actor & System Attribution**:
  * Messages support actor attribution via `sender_id REFERENCES persons(id)` or automated system dispatch (`sender_id = NULL`).
  * Categorization metadata: `system`, `role`, `asset`, `announcement`.
* **Administrative Broadcast & Direct Dispatch**:
  * Admin endpoint `POST /api/admin/messages` supporting targeted notifications to a specific user (`recipientId`) or system-wide broadcast to all registered persons (`recipientId = NULL` or `"all"`).
  * Direct modal in ClubHero user directory table (`✉️ Msg`) and Broadcast Announcement button in Messages view.

### `feat016`: Revoke Roles
* **Role Revocation**:
  * Unified role revocation endpoint `POST /api/persons/{id}/roles/{role}/revoke` shared across ClubHero and HubHero:
    * ClubHero revoking a role removes the corresponding `person_roles` entry (`DELETE FROM person_roles WHERE person_id = ? AND role = ?`).
    * HubHero revoking rider access asserts manager jurisdiction over the rider's hub and removes the rider from `person_roles` and `parking_riders`.
* **Safety Guards & Active Checkout Protection**:
  * Admin self-revocation strictly blocked with HTTP 400.
  * Rider role revocation rejected with HTTP 400 if an active cycle checkout exists (`status = 'active'`), preventing stranded cycles.
  * Hub boundary enforced: HubHeros cannot revoke riders from hubs they do not actively manage (returns HTTP 403).
* **Zero-Role Fallback & UI Integration**:
  * Users with zero active roles land gracefully on universal Messages inbox view.
  * ClubHero User Directory table provides `🚫 Revoke` action per non-admin role opening confirmation modal with reason input.
  * HubHero Registered Riders table provides `🚫 Revoke` action per rider opening confirmation modal with reason input.

### `feat017`: Cycle Master Specification, Donor Tracking & Dedicated Cycle Notes
* **Frame Geometry & Fit**:
  * Added `frame_type` (`Step-Through` vs `Step-Over`).
  * Added `frame_size` (`S`, `M`, `L`, `Kids`), `gear_type` (`Single-Speed`, `Geared`), and optional manufacturer `frame_serial`.
* **External Donor Attribution**:
  * External provenance tracking (`donor_name`, `donor_phone`, `donor_date`, `donor_notes`) without requiring donor user accounts.
  * Privacy boundary: Public/rider endpoints expose public attribution (`donor_name`), while concealing private details (`donor_phone`, `donor_notes`, `frame_serial`).
* **Dedicated Cycle Notes & History**:
  * Dedicated `cycle_notes` table for append-only chronological log of maintenance, damage, and inspection notes.
  * Endpoints `GET /api/cycles/{id}/notes` and `POST /api/cycles/{id}/notes` restricted to Hub Managers and Admins.

---

## 2. Database

### Relational Schema

#### Table: `persons`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique person identifier | `feat002` |
| `email` | `TEXT` | `UNIQUE NOT NULL COLLATE NOCASE` | Unique user email address | `feat002` |
| `name` | `TEXT` | `NOT NULL` | Display name | `feat002` |
| `password_hash` | `TEXT` | `NOT NULL` | 64-character hex PBKDF2-HMAC-SHA256 key | `feat002` |
| `password_salt` | `TEXT` | `NOT NULL` | 64-character hex 32-byte cryptographic salt | `feat002` |
| `dob` | `TEXT` | | Date of birth (YYYY-MM-DD) | `feat012` |
| `gender` | `TEXT` | `CHECK (gender IN ('Male', 'Female', 'Other', 'PreferNotToSay'))` | Gender classification | `feat012` |
| `mobile` | `TEXT` | | Primary mobile contact number | `feat012` |
| `comments` | `TEXT` | | Administrative / internal notes | `feat012` |
| `address` | `TEXT` | | Residential / building address | `feat012` |
| `emergency_name` | `TEXT` | | Emergency contact person name | `feat012` |
| `emergency_phone1` | `TEXT` | | Emergency contact primary phone | `feat012` |
| `emergency_phone2` | `TEXT` | | Emergency contact secondary phone | `feat012` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp | `feat002` |

* **Indexes**:
  * `idx_persons_email` on `persons(email)` (`feat002`)

#### Table: `person_roles`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique role assignment identifier | `feat002` |
| `person_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Foreign key to `persons.id` | `feat002` |
| `role` | `TEXT` | `NOT NULL CHECK (role IN ('Admin', 'Manager', 'Rider'))` | Assigned persona role | `feat002` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Assignment timestamp | `feat002` |

* **Constraints**:
  * `UNIQUE(person_id, role)` (`feat002`)
* **Indexes**:
  * `idx_person_roles_person_id` on `person_roles(person_id)` (`feat002`)

#### Table: `cities`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique city identifier | `feat003` |
| `name` | `TEXT` | `UNIQUE NOT NULL COLLATE NOCASE` | City name | `feat003` |
| `state` | `TEXT` | `NOT NULL` | State or region | `feat003` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp | `feat003` |

* **Indexes**:
  * `idx_cities_name` on `cities(name)` (`feat003`)

#### Table: `buildings`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique building identifier | `feat003` |
| `city_id` | `TEXT` | `NOT NULL REFERENCES cities(id) ON DELETE CASCADE` | Parent city foreign key | `feat003` |
| `name` | `TEXT` | `NOT NULL` | Building facility name | `feat003` |
| `building_type` | `TEXT` | `NOT NULL CHECK (building_type IN ('Private', 'Public'))` | Facility type classification (`Private` = Residential, `Public` = Campus/Office/Transit) | `feat003, fix005` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp | `feat003` |

* **Indexes**:
  * `idx_buildings_city_id` on `buildings(city_id)` (`feat003`)

#### Table: `parkings`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique parking stand identifier | `feat003` |
| `building_id` | `TEXT` | `NOT NULL REFERENCES buildings(id) ON DELETE CASCADE` | Parent building foreign key | `feat003` |
| `name` | `TEXT` | `NOT NULL` | Parking stand name | `feat003` |
| `capacity` | `INTEGER` | `NOT NULL DEFAULT 10` | Maximum docking capacity | `feat003` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp | `feat003` |

* **Indexes**:
  * `idx_parkings_building_id` on `parkings(building_id)` (`feat003`)

#### Table: `invitations`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique invitation record ID | `feat004` |
| `token` | `TEXT` | `UNIQUE NOT NULL` | Compact 22-char base64url random UUID | `feat004` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE CASCADE` | Target parking stand foreign key | `feat004` |
| `role` | `TEXT` | `NOT NULL CHECK (role IN ('Manager', 'Rider'))` | Target invitation role | `feat004` |
| `created_by` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Issuer foreign key to `persons.id` | `feat004` |
| `status` | `TEXT` | `NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'revoked'))` | Invitation state | `feat004` |
| `is_preapproved` | `INTEGER` | `NOT NULL DEFAULT 0` | 1 if single-use direct assignment, 0 if request approval | `fix002` |
| `expires_at` | `DATETIME` | `NOT NULL` | Expiry timestamp | `feat004` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp | `feat004` |

* **Indexes**:
  * `idx_invitations_token` on `invitations(token)` (`feat004`)
  * `idx_invitations_parking_id` on `invitations(parking_id)` (`feat004`)
  * `idx_invitations_parking_role_status` on `invitations(parking_id, role, status, expires_at)` (`feat004`)

#### Table: `manager_requests`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique request record ID | `feat005` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE CASCADE` | Target parking stand foreign key | `feat005` |
| `person_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Applicant person foreign key | `feat005` |
| `invitation_id` | `TEXT` | `REFERENCES invitations(id) ON DELETE SET NULL` | Originating invitation link | `feat005` |
| `status` | `TEXT` | `NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'))` | Application review state | `feat005` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Submission timestamp | `feat005` |
| `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Decision timestamp | `feat005` |

* **Constraints**:
  * `UNIQUE(parking_id, person_id, status)` (`feat005`)
* **Indexes**:
  * `idx_manager_requests_person` on `manager_requests(person_id)` (`feat005`)
  * `idx_manager_requests_parking` on `manager_requests(parking_id, status)` (`feat005`)

#### Table: `parking_managers`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique manager assignment record ID | `feat005` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE CASCADE` | Target parking stand foreign key | `feat005` |
| `person_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Assigned manager person foreign key | `feat005` |
| `assigned_by` | `TEXT` | `REFERENCES persons(id) ON DELETE SET NULL` | Administrator / system issuer | `feat005` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Assignment timestamp | `feat005` |

* **Constraints**:
  * `UNIQUE(parking_id, person_id)` (`feat005`)
* **Indexes**:
  * `idx_parking_managers_person` on `parking_managers(person_id)` (`feat005`)
  * `idx_parking_managers_parking` on `parking_managers(parking_id)` (`feat005`)

#### Table: `cycles`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique cycle internal UUID | `feat006` |
| `public_cycle_id` | `TEXT` | `UNIQUE NOT NULL COLLATE NOCASE` | Display identifier (e.g. `ABC-001`) | `feat006` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE RESTRICT` | Stationed parking stand foreign key | `feat006` |
| `company` | `TEXT` | `NOT NULL` | Brand / manufacturer | `feat006` |
| `model` | `TEXT` | `NOT NULL` | Bicycle model name | `feat006` |
| `colour` | `TEXT` | `NOT NULL` | Frame colour visual tag | `feat006` |
| `status` | `TEXT` | `NOT NULL DEFAULT 'Working' CHECK (status IN ('Working', 'Puncture', 'Broken'))` | Condition status | `feat006` |
| `lock_code` | `TEXT` | `NOT NULL` | Open mechanical combination code | `feat006` |
| `qr_code` | `TEXT` | `UNIQUE NOT NULL` | Compact 22-char base64url scannable token | `feat006` |
| `frame_type` | `TEXT` | `NOT NULL DEFAULT 'Step-Over' CHECK (frame_type IN ('Step-Through', 'Step-Over'))` | Frame geometry classification | `feat017` |
| `frame_size` | `TEXT` | `NOT NULL DEFAULT 'M' CHECK (frame_size IN ('S', 'M', 'L', 'Kids'))` | Rider fit sizing | `feat017` |
| `frame_serial` | `TEXT` | | Optional manufacturer serial number | `feat017` |
| `gear_type` | `TEXT` | `NOT NULL DEFAULT 'Single-Speed' CHECK (gear_type IN ('Single-Speed', 'Geared'))` | Drivetrain gearing type | `feat017` |
| `donor_name` | `TEXT` | | External donor attribution name | `feat017` |
| `donor_phone` | `TEXT` | | External donor contact (private to admin/manager) | `feat017` |
| `donor_date` | `TEXT` | | Donation date | `feat017` |
| `donor_notes` | `TEXT` | | External provenance notes (private) | `feat017` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Registration timestamp | `feat006` |
| `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Modification timestamp | `feat006` |

* **Indexes**:
  * `idx_cycles_public_id` on `cycles(public_cycle_id)` (`feat006`)
  * `idx_cycles_parking_id` on `cycles(parking_id)` (`feat006`)
  * `idx_cycles_qr_code` on `cycles(qr_code)` (`feat006`)
  * `idx_cycles_parking_lock_code` UNIQUE on `cycles(parking_id, lock_code)` (`feat013`)

#### Table: `cycle_notes`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique note identifier (`cn-...`) | `feat017` |
| `cycle_id` | `TEXT` | `NOT NULL REFERENCES cycles(id) ON DELETE CASCADE` | Associated cycle foreign key | `feat017` |
| `author_id` | `TEXT` | `NOT NULL REFERENCES persons(id)` | Author manager/admin foreign key | `feat017` |
| `category` | `TEXT` | `NOT NULL DEFAULT 'general' CHECK (category IN ('maintenance', 'damage', 'general'))` | Note category | `feat017` |
| `note` | `TEXT` | `NOT NULL` | Note content | `feat017` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Log timestamp | `feat017` |

* **Indexes**:
  * `idx_cycle_notes_cycle` on `cycle_notes(cycle_id)` (`feat017`)
  * `idx_cycle_notes_created` on `cycle_notes(created_at)` (`feat017`)

#### Table: `parking_riders`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique rider assignment identifier | `feat008` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE CASCADE` | Assigned parking stand foreign key | `feat008` |
| `person_id` | `TEXT` | `UNIQUE NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Rider user foreign key (enforces single shed) | `feat008` |
| `assigned_by` | `TEXT` | `REFERENCES persons(id) ON DELETE SET NULL` | Manager or Admin assigner foreign key | `feat008` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Enrollment timestamp | `feat008` |

* **Indexes**:
  * `idx_parking_riders_person` on `parking_riders(person_id)` (`feat008`)
  * `idx_parking_riders_parking` on `parking_riders(parking_id)` (`feat008`)

#### Table: `rider_requests`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique request identifier | `feat008` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE CASCADE` | Target parking stand foreign key | `feat008` |
| `person_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Applicant person foreign key | `feat008` |
| `invitation_id` | `TEXT` | `REFERENCES invitations(id) ON DELETE SET NULL` | Originating invitation link | `feat008` |
| `previous_parking_id` | `TEXT` | `REFERENCES parkings(id) ON DELETE SET NULL` | Previous parking stand for shed transfers | `feat008` |
| `status` | `TEXT` | `NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending'` | Workflow status | `feat008` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Application timestamp | `feat008` |
| `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Decision timestamp | `feat008` |

* **Indexes**:
  * `idx_rider_requests_person` on `rider_requests(person_id)` (`feat008`)
  * `idx_rider_requests_parking` on `rider_requests(parking_id, status)` (`feat008`)

#### Table: `cycle_checkouts`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique checkout session identifier | `feat009` |
| `cycle_id` | `TEXT` | `NOT NULL REFERENCES cycles(id) ON DELETE RESTRICT` | Checked-out cycle foreign key | `feat009` |
| `person_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Rider user foreign key | `feat009` |
| `parking_id` | `TEXT` | `NOT NULL REFERENCES parkings(id) ON DELETE RESTRICT` | Originating home stand foreign key | `feat009` |
| `checked_out_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Checkout timestamp | `feat009` |
| `returned_at` | `DATETIME` | | Return timestamp | `feat009` |
| `status` | `TEXT` | `NOT NULL CHECK (status IN ('active', 'returned')) DEFAULT 'active'` | Session state | `feat009` |
| `return_condition` | `TEXT` | `CHECK (return_condition IN ('Working', 'Puncture', 'Broken')) DEFAULT 'Working'` | Condition upon return | `feat010` |
| `return_notes` | `TEXT` | | Optional damage or issue description | `feat010` |

* **Indexes**:
  * `idx_cycle_checkouts_active_cycle` on `cycle_checkouts(cycle_id) WHERE status = 'active'` (`feat009`)
  * `idx_cycle_checkouts_active_person` on `cycle_checkouts(person_id) WHERE status = 'active'` (`feat009`)
  * `idx_cycle_checkouts_parking` on `cycle_checkouts(parking_id, status)` (`feat009`)
  * `idx_cycle_checkouts_person` on `cycle_checkouts(person_id, status)` (`feat009`)

#### Table: `password_resets`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique reset request identifier | `feat014` |
| `person_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Target user foreign key | `feat014` |
| `token` | `TEXT` | `UNIQUE NOT NULL` | 22-character unpadded base64url random UUID token | `feat014` |
| `created_by` | `TEXT` | `NOT NULL REFERENCES persons(id)` | Admin or Manager who generated the link | `feat014` |
| `expires_at` | `DATETIME` | `NOT NULL` | Expiry timestamp (24h default) | `feat014` |
| `used_at` | `DATETIME` | | Timestamp when reset was executed | `feat014` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp | `feat014` |

* **Indexes**:
  * `idx_password_resets_token` on `password_resets(token)` (`feat014`)
  * `idx_password_resets_person` on `password_resets(person_id)` (`feat014`)

#### Table: `messages`
| Column | Type | Constraints | Description | Feature |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | Unique notification/message identifier | `feat015` |
| `recipient_id` | `TEXT` | `NOT NULL REFERENCES persons(id) ON DELETE CASCADE` | Recipient user foreign key | `feat015` |
| `sender_id` | `TEXT` | `REFERENCES persons(id) ON DELETE SET NULL` | Sender user foreign key (`NULL` for automated system alerts) | `feat015` |
| `title` | `TEXT` | `NOT NULL` | Message headline | `feat015` |
| `body` | `TEXT` | `NOT NULL` | Full notification message body | `feat015` |
| `category` | `TEXT` | `NOT NULL DEFAULT 'system'` | Category classification (`system`, `role`, `asset`, `announcement`) | `feat015` |
| `is_read` | `INTEGER` | `NOT NULL DEFAULT 0` | Read flag (0 = unread, 1 = read) | `feat015` |
| `read_at` | `DATETIME` | | Timestamp when marked as read | `feat015` |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Message dispatch timestamp | `feat015` |

* **Indexes**:
  * `idx_messages_recipient` on `messages(recipient_id)` (`feat015`)
  * `idx_messages_unread` on `messages(recipient_id, is_read)` (`feat015`)
  * `idx_messages_created` on `messages(created_at)` (`feat015`)

### Migrations
| Migration | Description | Feature |
| :--- | :--- | :--- |
| `sqlsource/migrations/0001_auth.sql` | Authentication tables, roles, and indexes | `feat002` |
| `sqlsource/migrations/0002_locations.sql` | Location hierarchy: cities, buildings, parkings | `feat003` |
| `sqlsource/migrations/0003_invitations.sql` | Invitations table for managers and riders with expiry | `feat004` |
| `sqlsource/migrations/0004_invitation_preapproved.sql` | Pre-approved single-use flag on invitations | `fix002` |
| `sqlsource/migrations/0005_managers.sql` | Manager requests and parking managers rosters | `feat005` |
| `sqlsource/migrations/0006_cycles.sql` | Cycles table for bicycle inventory management | `feat006` |
| `sqlsource/migrations/0007_riders.sql` | Single-shed parking riders roster and transfer requests | `feat008` |
| `sqlsource/migrations/0008_checkouts.sql` | Cycle checkout sessions enforcing 1 active cycle per rider | `feat009` |
| `sqlsource/migrations/0009_damage_reporting.sql` | Cycle checkout damage and condition reporting on return | `feat010` |
| `sqlsource/migrations/0010_person_details.sql` | Add personal details and emergency contact to persons | `feat012` |
| `sqlsource/migrations/0011_unique_parking_lock_code.sql` | Ensure unique combination lock code per parking stand | `feat013` |
| `sqlsource/migrations/0012_password_resets.sql` | Password reset tokens table and indexes | `feat014` |
| `sqlsource/migrations/0013_messages.sql` | Messages and notifications table and indexes | `feat015` |
| `sqlsource/migrations/0014_cycle_specs_and_notes.sql` | Cycle frame specs, external donor tracking, and cycle notes table | `feat017` |

### Seed Files
| Seed File | Description | Feature |
| :--- | :--- | :--- |
| `sqlsource/seeds/seed-001-admin.sql` | Initial System Administrator (`admin@bycme.in`) | `feat002` |
| `sqlsource/seeds/seed-002-locations.sql` | Baseline Indian cities, buildings, and parking stands | `feat003` |
| `sqlsource/seeds/seed-003-invitations.sql` | Active sample parking manager invitation | `feat004, fix002` |
| `sqlsource/seeds/seed-004-managers.sql` | Sample applicant user and initial pending manager request | `feat005` |
| `sqlsource/seeds/seed-005-cycles.sql` | Baseline fleet stationed at `prk-tm-tower-a` | `feat006` |
| `sqlsource/seeds/seed-006-riders.sql` | Sample active riders (`kavita@bycme.in`, `rahim@bycme.in`), pending transfer (`deepak@bycme.in`), and active rider invitation | `feat008` |
| `sqlsource/seeds/seed-007-checkouts.sql` | Active sample cycle checkout session for `kavita@bycme.in` | `feat009` |
| `sqlsource/seeds/seed-008-password-resets.sql` | Active sample password reset token | `feat014` |
| `sqlsource/seeds/seed-009-messages.sql` | Baseline system notifications and user messages | `feat015` |

---

## 3. REST API

### Base URL
* Staging: `https://bycme-staging.bycme-backend.workers.dev`

### Contract Models
* `HealthStatus`: `{ status: string, timestamp: string, environment: string }` (`feat001`)
* `PersonRole`: `"Admin" | "Manager" | "Rider"` (`feat002`)
* `Gender`: `"Male" | "Female" | "Other" | "PreferNotToSay"` (`feat012`)
* `EmergencyContact`: `{ name?: string, phone1?: string, phone2?: string }` (`feat012`)
* `Person`: `{ id: string, email: string, name: string, parkingId?: string, parkingName?: string, dob?: string, gender?: Gender, mobile?: string, comments?: string, address?: string, emergencyContact?: EmergencyContact, roles: PersonRole[], createdAt: string }` (`feat002, feat012`)
* `UpdateMyProfileRequest`: `{ name?: string, dob?: string, gender?: Gender, mobile?: string, address?: string, emergencyContact?: EmergencyContact }` (`feat012`)
* `UpdatePersonAdminRequest`: `{ name?: string, dob?: string, gender?: Gender, mobile?: string, comments?: string, address?: string, emergencyContact?: EmergencyContact }` (`feat012`)
* `LoginRequest`: `{ email: string, password: string }` (`feat002`)
* `LoginResponse`: `{ token: string, user: Person }` (`feat002`)
* `RegisterRequest`: `{ name: string, email: string, password: string }` (`feat005`)
* `City`: `{ id: string, name: string, state: string, createdAt: string }` (`feat003`)
* `CreateCityRequest`: `{ name: string, state: string }` (`feat003`)
* `UpdateCityRequest`: `{ name?: string, state?: string }` (`feat003`)
* `BuildingType`: `"Private" | "Public"` (`feat003`)
* `Building`: `{ id: string, cityId: string, name: string, buildingType: BuildingType, createdAt: string, cityName?: string }` (`feat003`)
* `CreateBuildingRequest`: `{ cityId: string, name: string, buildingType: BuildingType }` (`feat003`)
* `UpdateBuildingRequest`: `{ cityId?: string, name?: string, buildingType?: BuildingType }` (`feat003`)
* `Parking`: `{ id: string, buildingId: string, name: string, capacity: int32, createdAt: string, buildingName?: string, cityName?: string, buildingType?: BuildingType }` (`feat003, fix005`)
* `CreateParkingRequest`: `{ buildingId: string, name: string, capacity: int32 }` (`feat003`)
* `UpdateParkingRequest`: `{ buildingId?: string, name?: string, capacity?: int32 }` (`feat003`)
* `InvitationStatus`: `"active" | "used" | "revoked"` (`feat004`)
* `CreateManagerInvitationRequest`: `{ durationHours?: int32, isPreapproved?: boolean }` (`feat004, fix002`)
* `ManagerInvitation`: `{ id: string, token: string, parkingId: string, role: PersonRole, createdBy: string, status: InvitationStatus, isPreapproved: boolean, expiresAt: string, inviteUrl: string, whatsappMessage: string, parkingName?: string, cityName?: string, createdByName?: string, createdAt: string }` (`feat004, fix002`)
* `InvitationDetails`: `{ token: string, role: PersonRole, isPreapproved: boolean, parkingId: string, parkingName: string, buildingName?: string, cityName?: string, createdByName?: string, expiresAt: string, currentParkingId?: string, currentParkingName?: string, currentCityName?: string }` (`feat005, feat008`)
* `ManagerRequestStatus`: `"pending" | "approved" | "rejected"` (`feat005`)
* `ManagerRequest`: `{ id: string, parkingId: string, personId: string, invitationId?: string, status: ManagerRequestStatus, createdAt: string, updatedAt: string, parkingName?: string, cityName?: string, personName?: string, personEmail?: string }` (`feat005`)
* `RiderRequest`: `{ id: string, parkingId: string, personId: string, invitationId?: string, previousParkingId?: string, isSwitch: boolean, status: ManagerRequestStatus, createdAt: string, updatedAt: string, parkingName?: string, cityName?: string, personName?: string, personEmail?: string, previousParkingName?: string, previousCityName?: string }` (`feat008`)
* `ParkingManager`: `{ id: string, parkingId: string, personId: string, assignedBy?: string, createdAt: string, parkingName?: string, cityName?: string, personName?: string, personEmail?: string }` (`feat005`)
* `ParkingRider`: `{ id: string, parkingId: string, personId: string, assignedBy?: string, createdAt: string, parkingName?: string, cityName?: string, personName?: string, personEmail?: string, personMobile?: string, emergencyName?: string, emergencyPhone1?: string }` (`feat008, feat012`)
* `RespondInvitationRequest`: `{ confirmSwitch?: boolean }` (`feat008`)
* `RespondInvitationResponse`: `{ action: string, status: string, message: string, currentParkingName?: string, currentCityName?: string, targetParkingName?: string, request?: ManagerRequest, riderRequest?: RiderRequest, parkingManager?: ParkingManager, parkingRider?: ParkingRider }` (`feat005, feat008`)
* `CycleStatus`: `"Working" | "Puncture" | "Broken"` (`feat006`)
* `FrameType`: `"Step-Through" | "Step-Over"` (`feat017`)
* `FrameSize`: `"S" | "M" | "L" | "Kids"` (`feat017`)
* `GearType`: `"Single-Speed" | "Geared"` (`feat017`)
* `Cycle`: `{ id: string, publicCycleId: string, parkingId: string, brand: string, cycleModel: string, colour: string, status: CycleStatus, lockCode?: string, qrCode: string, qrUrl: string, createdAt: string, updatedAt: string, parkingName?: string, cityName?: string, isAvailable?: boolean, isCheckedOutByMe?: boolean, frameType?: FrameType, frameSize?: FrameSize, frameSerial?: string, gearType?: GearType, donorName?: string, donorPhone?: string, donorDate?: string, donorNotes?: string }` (`feat006, feat009, feat017`)
* `CreateCycleRequest`: `{ publicCycleId?: string, brand: string, cycleModel: string, colour: string, status?: CycleStatus, lockCode: string, qrCode?: string, frameType?: FrameType, frameSize?: FrameSize, frameSerial?: string, gearType?: GearType, donorName?: string, donorPhone?: string, donorDate?: string, donorNotes?: string }` (`feat006, fix006, feat017`)
* `UpdateCycleRequest`: `{ brand?: string, cycleModel?: string, colour?: string, status?: CycleStatus, lockCode?: string, qrCode?: string, parkingId?: string, frameType?: FrameType, frameSize?: FrameSize, frameSerial?: string, gearType?: GearType, donorName?: string, donorPhone?: string, donorDate?: string, donorNotes?: string }` (`feat006, feat017`)
* `CycleNote`: `{ id: string, cycleId: string, authorId: string, authorName?: string, category: string, note: string, createdAt: string }` (`feat017`)
* `CreateCycleNoteRequest`: `{ note: string, category?: string }` (`feat017`)
* `CheckoutStatus`: `"active" | "returned"` (`feat009`)
* `CycleCheckout`: `{ id: string, cycleId: string, personId: string, parkingId: string, checkedOutAt: string, returnedAt?: string, status: CheckoutStatus, publicCycleId?: string, brand?: string, cycleModel?: string, colour?: string, lockCode?: string, parkingName?: string, cityName?: string, returnCondition?: CycleStatus, returnNotes?: string }` (`feat009, feat010`)
* `ReturnCycleRequest`: `{ condition?: CycleStatus, notes?: string }` (`feat010`)
* `ActiveCheckoutResponse`: `{ activeCheckout?: CycleCheckout }` (`feat009`)
* `HomeParkingResponse`: `{ parking: Parking, cycles: Cycle[], activeCheckout?: CycleCheckout }` (`feat009`)
* `PasswordResetResponse`: `{ id: string, token: string, resetUrl: string, whatsappUrl: string, whatsappMessage: string, expiresAt: string, personName: string, personEmail: string, personMobile?: string }` (`feat014`)
* `PasswordResetTokenInfo`: `{ valid: boolean, personName: string, personEmail: string, expiresAt: string }` (`feat014`)
* `ExecutePasswordResetRequest`: `{ token: string, password: string }` (`feat014`)
* `ExecutePasswordResetResponse`: `{ success: boolean, message: string }` (`feat014`)
* `SystemMessage`: `{ id: string, recipientId: string, senderId?: string, senderName?: string, title: string, body: string, category: string, isRead: boolean, readAt?: string, createdAt: string }` (`feat015`)
* `CreateAdminMessageRequest`: `{ recipientId?: string, title: string, body: string, category?: string }` (`feat015`)
* `MarkAllMessagesReadResponse`: `{ success: boolean, markedCount: int32 }` (`feat015`)

### Endpoints Table

| Feature | Method | URL | Description | Auth / Headers | Request Body | Response Body |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `feat001` | `GET` | `/api/health` | Health check and heartbeat | None | None | `HealthStatus` |
| `feat002` | `POST` | `/api/auth/login` | Authenticate credentials; return session token + user profile | None | `LoginRequest` | `LoginResponse` |
| `feat005` | `POST` | `/api/auth/register` | Register new applicant account; return session token + profile | None | `RegisterRequest` | `LoginResponse` |
| `feat002, fix001` | `GET` | `/api/auth/me` | Return active authenticated user profile & roles | `Authorization: Bearer <token>` | None | `Person` |
| `feat012` | `PUT` | `/api/auth/me` | Self-service update of user personal details | `Authorization: Bearer <token>` | `UpdateMyProfileRequest` | `Person` |
| `feat002, fix001` | `GET` | `/api/persons` | List persons and assigned roles | `Authorization: Bearer <token>` (Admin) | None | `Person[]` |
| `feat012` | `PUT` | `/api/persons/{id}` | Update person details, contact info, and comments | `Authorization: Bearer <token>` (Admin) | `UpdatePersonAdminRequest` | `Person` |
| `feat003` | `GET` | `/api/cities` | List all cities | `Authorization: Bearer <token>` | None | `City[]` |
| `feat003` | `POST` | `/api/cities` | Create new city | `Authorization: Bearer <token>` (Admin) | `CreateCityRequest` | `City` |
| `feat003` | `PUT` | `/api/cities/{id}` | Update city spelling / state | `Authorization: Bearer <token>` (Admin) | `UpdateCityRequest` | `City` |
| `feat003` | `GET` | `/api/buildings` | List all buildings with city details | `Authorization: Bearer <token>` | None | `Building[]` |
| `feat003` | `POST` | `/api/buildings` | Create new building in a city | `Authorization: Bearer <token>` (Admin) | `CreateBuildingRequest` | `Building` |
| `feat003` | `PUT` | `/api/buildings/{id}` | Update building spelling / details | `Authorization: Bearer <token>` (Admin) | `UpdateBuildingRequest` | `Building` |
| `feat003` | `GET` | `/api/parkings` | List all parking stands with parent details | `Authorization: Bearer <token>` | None | `Parking[]` |
| `feat003` | `POST` | `/api/parkings` | Create new parking stand | `Authorization: Bearer <token>` (Admin) | `CreateParkingRequest` | `Parking` |
| `feat003` | `PUT` | `/api/parkings/{id}` | Update parking stand spelling / capacity | `Authorization: Bearer <token>` (Admin) | `UpdateParkingRequest` | `Parking` |
| `feat004, fix002, fix005` | `POST` | `/api/parkings/{id}/manager-invitations` | Generate manager invitation link & WhatsApp text with expiry (Private residential parkings only) | `Authorization: Bearer <token>` (Admin) | `CreateManagerInvitationRequest` | `ManagerInvitation` |
| `feat004, fix002` | `GET` | `/api/parkings/{id}/manager-invitations` | List unexpired active manager invitations for parking | `Authorization: Bearer <token>` (Admin) | None | `ManagerInvitation[]` |
| `feat008` | `POST` | `/api/parkings/{id}/rider-invitations` | Generate rider invitation link & WhatsApp text with expiry (Manager only) | `Authorization: Bearer <token>` (Manager) | `CreateManagerInvitationRequest` | `ManagerInvitation` |
| `feat008` | `GET` | `/api/parkings/{id}/rider-invitations` | List active unexpired rider invitations for parking stand | `Authorization: Bearer <token>` (Manager) | None | `ManagerInvitation[]` |
| `feat008` | `POST` | `/api/parkings/{id}/rider-invitations/{invitationId}/revoke` | Revoke / expire rider invitation immediately | `Authorization: Bearer <token>` (Manager) | None | `ManagerInvitation` |
| `feat005` | `GET` | `/api/invitations/{token}` | Public inspection of invitation link details and caller's current parking assignment | None / Optional Bearer | None | `InvitationDetails` |
| `feat005, fix005, feat008, fix008` | `POST` | `/api/invitations/{token}/respond` | Submit manager/rider request or claim assignment; detects and confirms shed transfer (enforces atomic redemption for pre-approved invitations) | `Authorization: Bearer <token>` | `RespondInvitationRequest` | `RespondInvitationResponse` |
| `feat005` | `GET` | `/api/me/manager-requests` | List current user's submitted manager requests | `Authorization: Bearer <token>` | None | `ManagerRequest[]` |
| `feat005` | `GET` | `/api/admin/manager-requests` | List all submitted manager requests across parkings | `Authorization: Bearer <token>` (Admin) | None | `ManagerRequest[]` |
| `feat005, fix005, fix010` | `POST` | `/api/admin/manager-requests/{id}/approve` | Approve manager request, create manager assignment, add role (enforces atomic optimistic locking) | `Authorization: Bearer <token>` (Admin) | None | `ManagerRequest` |
| `feat005, fix010` | `POST` | `/api/admin/manager-requests/{id}/reject` | Reject manager request (enforces atomic optimistic locking) | `Authorization: Bearer <token>` (Admin) | None | `ManagerRequest` |
| `feat008` | `GET` | `/api/me/parkings/{id}/rider-requests` | List rider access requests for managed stand with transfer indicator | `Authorization: Bearer <token>` (Manager) | None | `RiderRequest[]` |
| `feat008, fix010` | `POST` | `/api/me/parkings/{id}/rider-requests/{requestId}/approve` | Approve rider access request, reassign parking stand, assign Rider role (enforces atomic optimistic locking) | `Authorization: Bearer <token>` (Manager) | None | `RiderRequest` |
| `feat008, fix010` | `POST` | `/api/me/parkings/{id}/rider-requests/{requestId}/reject` | Reject rider access request (enforces atomic optimistic locking) | `Authorization: Bearer <token>` (Manager) | None | `RiderRequest` |
| `feat008` | `GET` | `/api/me/parkings/{id}/riders` | List active authorized riders roster for managed parking stand | `Authorization: Bearer <token>` (Manager) | None | `ParkingRider[]` |
| `fix003` | `GET` | `/api/admin/invitations` | List invitations across all parking stations with joined details | `Authorization: Bearer <token>` (Admin) | None | `ManagerInvitation[]` |
| `fix003` | `POST` | `/api/admin/invitations/{id}/revoke` | Revoke / expire invitation link immediately | `Authorization: Bearer <token>` (Admin) | None | `ManagerInvitation` |
| `feat006, fix004` | `GET` | `/api/me/parkings` | List parking stations managed by caller | `Authorization: Bearer <token>` (Manager) | None | `Parking[]` |
| `feat006, fix004` | `GET` | `/api/parkings/{id}/cycles` | List cycles stationed at parking stand | `Authorization: Bearer <token>` (Manager) | None | `Cycle[]` |
| `feat006, fix004, fix006, feat013, fix007, feat017` | `POST` | `/api/parkings/{id}/cycles` | Register new cycle to parking stand with frame specs & donor info (backend auto-assigns cycle ID with retry loop, enforces unique lock code per hub) | `Authorization: Bearer <token>` (Manager) | `CreateCycleRequest` | `Cycle` |
| `feat006, fix004, fix006, feat013, feat017` | `PUT` | `/api/cycles/{id}` | Update cycle condition, lock code, QR code, frame specs, donor details, or metadata (enforces unique lock code per hub) | `Authorization: Bearer <token>` (Manager) | `UpdateCycleRequest` | `Cycle` |
| `feat017` | `GET` | `/api/cycles/{id}/notes` | List chronological cycle maintenance, damage, and inspection notes | `Authorization: Bearer <token>` (Manager/Admin) | None | `CycleNote[]` |
| `feat017` | `POST` | `/api/cycles/{id}/notes` | Append maintenance, damage, or general inspection note to cycle | `Authorization: Bearer <token>` (Manager/Admin) | `CreateCycleNoteRequest` | `CycleNote` |
| `feat006, feat009` | `GET` | `/api/cycles/lookup/{identifier}` | Search cycle by publicCycleId or qr_code (reveals lockCode only if active checkout exists) | Optional `Authorization: Bearer <token>` | None | `Cycle` |
| `feat009` | `GET` | `/api/me/active-checkout` | Return caller's current active cycle checkout session | `Authorization: Bearer <token>` | None | `ActiveCheckoutResponse` |
| `feat009` | `GET` | `/api/me/home-parking` | Return rider's assigned home parking stand and stationed cycles fleet | `Authorization: Bearer <token>` (Rider) | None | `HomeParkingResponse` |
| `feat009, fix009` | `POST` | `/api/cycles/{id}/checkout` | Checkout cycle at home stand (validates 1 cycle limit, condition, home stand; reveals lock code; maps concurrent checkout races to 409) | `Authorization: Bearer <token>` (Rider) | None | `CycleCheckout` |
| `feat009, feat010, fix009` | `POST` | `/api/checkouts/{id}/return` | Check-in / return cycle back to stand with damage / condition report; marks cycle out of service if damaged (enforces atomic return transition) | `Authorization: Bearer <token>` | `ReturnCycleRequest` | `CycleCheckout` |
| `feat014` | `POST` | `/api/persons/{id}/password-reset` | Generate password reset link and WhatsApp URL (Admin: any person; Manager: riders/managers at managed hub) | `Authorization: Bearer <token>` (Admin/Manager) | None | `PasswordResetResponse` |
| `feat014` | `GET` | `/api/auth/reset-password/{token}` | Public validation of reset token returning recipient information | None | None | `PasswordResetTokenInfo` |
| `feat014` | `POST` | `/api/auth/reset-password` | Public execution of password reset updating user credentials | None | `ExecutePasswordResetRequest` | `ExecutePasswordResetResponse` |
| `feat015` | `GET` | `/api/me/messages` | List caller messages and system notifications with optional status query (`?status=unread/read`) | `Authorization: Bearer <token>` | None | `SystemMessage[]` |
| `feat015` | `POST` | `/api/me/messages/{id}/read` | Mark individual user message as read | `Authorization: Bearer <token>` | None | `SystemMessage` |
| `feat015` | `POST` | `/api/me/messages/mark-all-read` | Mark all unread messages for caller as read | `Authorization: Bearer <token>` | None | `MarkAllMessagesReadResponse` |
| `feat015` | `POST` | `/api/admin/messages` | Dispatch targeted notification (`recipientId`) or broadcast to all registered users (`recipientId = NULL/all`) | `Authorization: Bearer <token>` (Admin) | `CreateAdminMessageRequest` | `SystemMessage[]` |
| `feat016` | `POST` | `/api/persons/{id}/roles/{role}/revoke` | Revoke Manager or Rider role from user (Admin: any person; Manager: riders at managed hub; blocks self-revocation; asserts no active checkouts; dispatches notification) | `Authorization: Bearer <token>` (Admin/Manager) | None | `Person` |

---

## 4. Client URL Schemes & Deep Links

| Route / Scheme | Purpose | Feature | Target User |
| :--- | :--- | :--- | :--- |
| `/#/join/mgr/<token>` | Manager invitation landing page (login/register + claim or request management) | `feat004, feat005` | Prospective Manager |
| `/#/join/rider/<token>` | Rider invitation landing page (login/register + claim or request rider access with single-shed transfer confirmation) | `feat008` | Prospective / Existing Rider |
| `/#/cycle/<qr_code>` | Cycle QR code lookup and scan-to-ride portal (view status, login/register, validate, and unlock) | `feat009` | Authorized Resident Rider |
| `/#/reset-password/<token>` | Password reset landing page (inspect token, input new password, and proceed to login) | `feat014` | User resetting forgotten password |
