# Velero Backup Management Plugin for Headlamp

A Headlamp plugin that surfaces Velero **Backup** custom resources as first-class list and detail views, colour-coded by real backup phase — built as a POC for the LFX Mentorship 2026 Term 3 project [**CNCF · Headlamp: Velero Backup Management Plugin**](https://github.com/kubernetes-sigs/headlamp) (mentors [@illume](https://github.com/illume) and [@ashu8912](https://github.com/ashu8912)).

**Target repo:** [`kubernetes-sigs/headlamp`](https://github.com/kubernetes-sigs/headlamp) / [`headlamp-k8s/plugins`](https://github.com/headlamp-k8s/plugins) · **Prior standing:** merged PR [#5558](https://github.com/kubernetes-sigs/headlamp/pull/5558) in `kubernetes-sigs/headlamp`, plus open PR [#1206](https://github.com/headlamp-k8s/plugins/pull/1206) in `headlamp-k8s/plugins`

---

## What this proves

- **I can build the CRD-driven plugin this mentorship is actually about.** Resource classes via `makeCustomResourceClass`, a sidebar section, routes, a `ResourceListView` list, and a custom detail view — the same shape as the Flux plugin the project points at as the reference.
- **I read Velero's API rather than guessing at phases.** `status.phase` is a thirteen-value enum, and three of those values are *partial* failures that produced usable data. Collapsing that onto Headlamp's four-value `StatusLabel` is the one real piece of domain modelling here, and it lives in [one table](src/resources.tsx) rather than being re-derived per view.
- **I handled the field that Velero users most often misread.** An empty `spec.includedNamespaces` means *all namespaces*, not *none*. The UI spells that out as `* (all namespaces)` instead of rendering a blank cell.
- **I gated the sidebar on CRD presence**, so the section does not appear on clusters without Velero — using `registerSidebarEntryFilter`, the mechanism the Flux plugin uses for the same purpose.
- **In-flight phases are neutral, not green.** `InProgress`, `Finalizing` and `Queued` map to no status colour, so a running backup can never be misread as a finished one.

## Architecture

```mermaid
flowchart TD
    subgraph cluster["Kubernetes cluster"]
        CRD["CustomResourceDefinition<br/>backups.velero.io"]
        B["Backup CRs<br/>velero.io/v1"]
    end

    subgraph plugin["Plugin — src/"]
        R["resources.tsx<br/>makeCustomResourceClass<br/>Backup · Restore · Schedule · BSL"]
        P["BACKUP_PHASE_STATUS<br/>13 Velero phases → 4 StatusLabel states"]
        H["useVeleroInstalled()<br/>checks the Backup CRD exists"]
        I["index.tsx<br/>registerSidebarEntry<br/>registerRoute<br/>registerSidebarEntryFilter"]
    end

    subgraph views["Views"]
        L["BackupList<br/><i>ResourceListView</i><br/>name · phase · errors · warnings<br/>namespaces · storage location · expires"]
        D["BackupDetail<br/><i>SectionBox + NameValueTable</i><br/>Status · Spec · validation errors"]
    end

    CRD --> H
    B --> R
    R --> L
    R --> D
    P --> L
    P --> D
    H --> I
    I --> L
    L -->|"/velero/backups/:namespace/:name"| D

    H -->|"CRD absent"| X["sidebar entry hidden"]

    style R fill:#e3f2fd
    style P fill:#fff3e0
    style L fill:#e8f5e9
    style D fill:#e8f5e9
    style X fill:#ffebee
```

## Phase mapping

Velero's full `BackupPhase` enum, mapped onto Headlamp's `StatusLabel`:

| Velero phase | Status | Why |
|---|---|---|
| `Completed` | 🟢 success | The only unambiguously good terminal state |
| `PartiallyFailed`, `WaitingForPluginOperationsPartiallyFailed`, `FinalizingPartiallyFailed` | 🟡 warning | Produced usable data, just not all of it — an error colour would overstate it |
| `Failed`, `FailedValidation` | 🔴 error | Terminal, nothing usable |
| `New`, `Queued`, `ReadyToStart`, `InProgress`, `WaitingForPluginOperations`, `Finalizing`, `Deleting` | ⚪ neutral | In flight — deliberately *not* success |
| anything Velero adds later | ⚪ neutral | Unknown phases degrade instead of throwing |

## Run it

Requires **Node 18+** and a Kubernetes cluster with [Velero](https://velero.io/docs/main/basic-install/) installed.

```bash
git clone https://github.com/prabindersinghh/headlamp-velero-plugin-poc.git
cd headlamp-velero-plugin-poc

npm install
npm run tsc      # type-check
npm run build    # produces dist/main.js
```

To load it into Headlamp, copy the built plugin into Headlamp's plugin directory and restart:

```bash
mkdir -p ~/.config/Headlamp/plugins/velero
cp -r dist package.json ~/.config/Headlamp/plugins/velero/
```

Or run it in watch mode against a running Headlamp:

```bash
npm start
```

The **Velero** section then appears in the sidebar — on clusters where the `backups.velero.io` CRD exists.

## What's in the box

| File | Role |
|---|---|
| [`src/resources.tsx`](src/resources.tsx) | Resource classes for `Backup`, `Restore`, `Schedule`, `BackupStorageLocation`; the `BackupPhase` enum and the phase → status table |
| [`src/backups/BackupList.tsx`](src/backups/BackupList.tsx) | List view — columns mirroring `velero backup get`, plus namespaces and storage location |
| [`src/backups/BackupDetail.tsx`](src/backups/BackupDetail.tsx) | Detail view — Status and Spec split apart; `validationErrors` / `failureReason` shown only when set |
| [`src/backups/shared.tsx`](src/backups/shared.tsx) | Presentation helpers — phase label, error/warning counts, timestamps, progress |
| [`src/useVeleroInstalled.ts`](src/useVeleroInstalled.ts) | CRD-presence check backing the sidebar filter |
| [`src/index.tsx`](src/index.tsx) | All registration in one readable file |

## Scope and limitations

Stated plainly.

- **Not verified against a live cluster.** This is the significant one: no Kubernetes cluster with Velero installed was available on the development machine, so the views have **not** been rendered against real Backup CRs. Every phase value, field path and CRD name was taken from the Velero v1 API, but seeing it on screen is still outstanding.
- **Backup only.** `Restore`, `Schedule` and `BackupStorageLocation` resource classes are defined but have no views yet — deliberately, per @illume's guidance to leave some scope as good-first-issues.
- **Read-only.** No create, delete, or restore-from-backup actions.
- **No unit tests.** The logic that would most benefit from them is the phase mapping in `src/resources.tsx`; that is the first thing I would add.
- **Not submitted upstream** — this is a standalone POC repo, not a PR against `headlamp-k8s/plugins`.

## Why me

Prior upstream work in these communities:

- **Headlamp [#5558](https://github.com/kubernetes-sigs/headlamp/pull/5558)** — merged
- **headlamp-k8s/plugins [#1206](https://github.com/headlamp-k8s/plugins/pull/1206)** — open, install-detection fix across the cert-manager, keda and volcano plugins
- **Kubeflow SDK [#402](https://github.com/kubeflow/sdk/pull/402)** — merged
- **Kubeflow SDK [#401](https://github.com/kubeflow/sdk/pull/401)** — OpenTelemetry instrumentation, open

Companion POCs for the other two projects I'm applying to:
[otelc-gemini-instrumentation-poc](https://github.com/prabindersinghh/otelc-gemini-instrumentation-poc) ·
[kfp-pod-lifecycle-diagnostics-poc](https://github.com/prabindersinghh/kfp-pod-lifecycle-diagnostics-poc)

---

Apache 2.0, matching `kubernetes-sigs/headlamp`.

**Author:** Prabinder Singh · [@prabindersinghh](https://github.com/prabindersinghh)
