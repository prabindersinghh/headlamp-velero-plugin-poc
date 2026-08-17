# Technical Requirements Document (TRD)
## POC: Velero Backup Management Plugin for Headlamp

**Author:** Prabinder Singh
**Target project:** CNCF — Headlamp: *Velero Backup Management Plugin* (LFX Term 3, 2026)
**Target repo:** `kubernetes-sigs/headlamp` (plugin) / `headlamp-k8s/plugins`
**Mentors:** René Dudfield (@illume), Ashu Ghildiyal (@ashu8912)
**Prior standing:** merged PR #5558 in `kubernetes-sigs/headlamp`
**Status:** POC spec / build plan

---

## 1. Purpose & Scope

### 1.1 Purpose
Demonstrate a working Headlamp plugin that surfaces Velero **Backup** custom
resources in list + detail views inside the Headlamp UI — color-coded by real
backup phase — proving I can build the CRD-driven plugin the mentorship asks for.

### 1.2 In scope (the POC)
- A plugin scaffolded with `@kinvolk/headlamp-plugin` that registers a **Velero**
  sidebar section (gated on CRD presence).
- A **Backup list view** (name, phase [color-coded], errors, warnings, expiration,
  included namespaces, storage location).
- A **Backup detail view** (spec + status: phase, progress, timestamps, errors/warnings).
- A resource class for `backups.velero.io/v1` extending `KubeObject`.

### 1.3 Out of scope (POC stage; mentorship-phase work)
- Restore / Schedule / BackupStorageLocation / VolumeSnapshotLocation full views
  (add after Backup lands; per @illume's guidance leave some as good-first-issues).
- Triggering backups/restores (write actions) — read-first for the POC.
- Map-view relationship graph (a later enhancement).

---

## 2. Architecture Context (verified)

- **Headlamp core:** React / TypeScript / MUI. Plugins are separate TS/React
  packages loaded at runtime, built with the `@kinvolk/headlamp-plugin` CLI.
- **Registration API** (`@kinvolk/headlamp-plugin/lib`): `registerSidebarEntry`,
  `registerRoute`, `registerDetailsViewSection`,
  `registerResourceTableColumnsProcessor`, and `registerSidebarEntryFilter`
  (hide entries when required CRDs are absent).
- **CRD modeling:** extend `KubeObject` via `makeCustomResourceClass`
  (group `velero.io`, version `v1`); render lists with `ResourceListView` and
  details with `registerRoute` + a detail component.
- **Reference to model on: the Flux plugin.**
  - `flux/src/common/Resources.tsx` — CRD classes extending `KubeObject`.
  - `flux/src/index.tsx` — hierarchical sidebar/route registration.
  - Health computed from `status.conditions` (Ready=True).
  - `registerSidebarEntryFilter` gates the sidebar on CRD presence
    (pattern: `useFluxCheck()` → for Velero, check `backups.velero.io`).

---

## 3. Requirements

### 3.1 Functional
| ID | Requirement |
|----|-------------|
| F1 | Plugin registers a "Velero" sidebar section, hidden when `velero.io` CRDs are absent. |
| F2 | Backup list view shows name, phase (color-coded), errors, warnings, expiration, namespaces, storage location. |
| F3 | Clicking a backup opens a detail view with spec + full status. |
| F4 | Phase colors map to the real Velero `BackupPhase` enum (§3.2). |
| F5 | Graceful empty/loading/error states (no crash when no backups exist). |

### 3.2 Velero data model (verified)
- **CRDs (`velero.io/v1`):** Backup, Restore, Schedule, BackupStorageLocation,
  VolumeSnapshotLocation.
- **Backup fields that matter:**
  - spec: `includedNamespaces`, `excludedNamespaces`, `ttl`, `storageLocation`,
    `volumeSnapshotLocations`
  - status: `phase`, `errors`, `warnings`, `expiration`, `startTimestamp`,
    `completionTimestamp`, `progress`
- **Full `BackupPhase` enum → color:**
  | Phase | Color |
  |-------|-------|
  | Completed | green |
  | InProgress, Queued, ReadyToStart, Finalizing, WaitingForPluginOperations | blue |
  | New | grey |
  | PartiallyFailed, FinalizingPartiallyFailed, WaitingForPluginOperationsPartiallyFailed | amber |
  | Failed, FailedValidation | red |
  | Deleting | grey |

### 3.3 Non-functional
- Follow Headlamp UX patterns (tables, icons, detail layouts) — consistency with core.
- TypeScript/React; plugin builds cleanly with `headlamp-plugin build`.
- README + a short demo (screenshot/gif).
- Hand-written code; small finished PR (per @illume's 1–2-finished-PRs norm).

---

## 4. Design

### 4.1 Components
```
velero/src/index.tsx              # registration: sidebar section + routes + CRD-presence filter
velero/src/resources.tsx          # KubeObject classes: Backup (+ stubs for Restore/Schedule/BSL/VSL)
velero/src/backups/BackupList.tsx # ResourceListView with the §3.2 columns
velero/src/backups/BackupDetail.tsx # spec + status detail
velero/src/common/phase.ts        # BackupPhase -> color/severity mapping (pure, tested)
velero/package.json
velero/README.md
```

### 4.2 Resource class (pattern from Flux `Resources.tsx`)
```ts
import { makeCustomResourceClass } from '@kinvolk/headlamp-plugin/lib/K8s/crd';

const Backup = makeCustomResourceClass({
  apiInfo: [{ group: 'velero.io', version: 'v1' }],
  isNamespaced: true,
  singularName: 'Backup',
  pluralName: 'backups',
});
```

### 4.3 Phase mapping (pure, unit-testable)
```ts
export function backupPhaseColor(phase: string): 'green'|'blue'|'amber'|'red'|'grey' {
  // map the full BackupPhase enum per §3.2; default 'grey' for unknown
}
```

### 4.4 Sidebar gating (pattern from Flux `useFluxCheck`)
`registerSidebarEntryFilter` returns null for the Velero section unless
`backups.velero.io` exists in the cluster — so the plugin is invisible on
clusters without Velero installed.

---

## 5. Validation Plan
1. `npx @kinvolk/headlamp-plugin create velero`; `npm install`; `headlamp-plugin build` — clean build.
2. Install Velero in a Kind/minikube cluster (Helm `vmware-tanzu/velero`) + create sample Backups spanning several phases.
3. Run Headlamp (desktop or dev server) with the plugin; verify:
   - sidebar section appears only when Velero CRDs present,
   - list shows all sample backups with correct color per phase,
   - detail view renders spec + status,
   - empty/loading/error states behave.
4. Unit-test `backupPhaseColor` across the full enum (incl. unknown → grey).

## 6. Risks & Mitigations
| Risk | Mitigation |
|------|-----------|
| Plugin API drift vs docs | Model exactly on the current in-repo Flux plugin, not just docs. |
| Phase enum incompleteness | Use the full verified enum (§3.2); default-safe for unknowns. |
| Scope creep (all 5 CRDs) | Ship Backup only for the POC; others are mentorship-phase / good-first-issues. |
| Looks AI-generated | Hand-write; mirror Flux idioms; explain choices in PR; you already have standing via #5558. |

## 7. Deliverables
- Working Velero plugin: Backup list + detail, CRD-gated sidebar, phase colors.
- `backupPhaseColor` pure util + unit tests.
- README with one-command run + screenshot/gif.
- Basis for the cover letter: *"I built a working Velero Backup management view for Headlamp — here it is — and I already have a merged Headlamp PR (#5558)."*

---

## 8. Honesty notes (carry into the PR)
- Confirm the current Headlamp plugin API against the **in-repo Flux/Prometheus plugin** on `main` (not only docs.headlamp.dev) — the plugin API evolves; match what's shipping.
- Locate the exact Term 3 Velero LFX **issue number** in `kubernetes-sigs/headlamp` / cncf/mentoring `03-Sep-Nov` and read its precise deliverables before scoping the PR.
- Verify `makeCustomResourceClass` import path + signature against the installed `@kinvolk/headlamp-plugin` version (API surface has changed across versions).
- Per @illume: 1–2 finished PRs, leave good-first-issues for newcomers — so land Backup cleanly before adding Restore/Schedule.
