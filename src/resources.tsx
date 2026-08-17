/*
 * Copyright 2026 The Kubernetes Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Resource classes for the Velero CRDs, plus the phase model.
 *
 * Velero's Backup phase is a real enum with thirteen values, several of which
 * are terminal-but-not-successful (`PartiallyFailed`, `FailedValidation`) and
 * several of which are transient (`WaitingForPluginOperations`, `Finalizing`).
 * Mapping it onto Headlamp's four-value StatusLabel is the one piece of domain
 * knowledge this plugin encodes, so it lives here in one table rather than
 * being re-derived per view.
 */

import { K8s } from '@kinvolk/headlamp-plugin/lib';

const { makeCustomResourceClass } = K8s.crd;

export const VELERO_GROUP = 'velero.io';
export const VELERO_VERSION = 'v1';

/**
 * The full BackupPhase enum from
 * github.com/vmware-tanzu/velero/pkg/apis/velero/v1.
 */
export type BackupPhase =
  | 'New'
  | 'Queued'
  | 'ReadyToStart'
  | 'FailedValidation'
  | 'InProgress'
  | 'WaitingForPluginOperations'
  | 'WaitingForPluginOperationsPartiallyFailed'
  | 'Finalizing'
  | 'FinalizingPartiallyFailed'
  | 'Completed'
  | 'PartiallyFailed'
  | 'Failed'
  | 'Deleting';

/** Headlamp's StatusLabel accepts only these. */
export type HeadlampStatus = 'success' | 'warning' | 'error' | '';

/**
 * Phase -> StatusLabel status.
 *
 * `PartiallyFailed` and the two `...PartiallyFailed` waiting phases are
 * warnings, not errors: the backup produced usable data, just not all of it.
 * Pending/in-flight phases deliberately map to '' (neutral) rather than
 * success, so a running backup never reads as a finished one.
 */
export const BACKUP_PHASE_STATUS: Readonly<Record<BackupPhase, HeadlampStatus>> = {
  New: '',
  Queued: '',
  ReadyToStart: '',
  InProgress: '',
  WaitingForPluginOperations: '',
  Finalizing: '',
  Deleting: '',

  WaitingForPluginOperationsPartiallyFailed: 'warning',
  FinalizingPartiallyFailed: 'warning',
  PartiallyFailed: 'warning',

  Completed: 'success',

  FailedValidation: 'error',
  Failed: 'error',
};

/** Maps a phase onto a StatusLabel status, defaulting unknown phases to neutral. */
export function backupPhaseStatus(phase?: string): HeadlampStatus {
  if (!phase) {
    return '';
  }
  // A phase Velero adds later degrades to neutral instead of throwing.
  return BACKUP_PHASE_STATUS[phase as BackupPhase] ?? '';
}

export interface BackupSpec {
  includedNamespaces?: string[];
  excludedNamespaces?: string[];
  includedResources?: string[];
  excludedResources?: string[];
  storageLocation?: string;
  volumeSnapshotLocations?: string[];
  ttl?: string;
  snapshotVolumes?: boolean;
  includeClusterResources?: boolean;
  defaultVolumesToFsBackup?: boolean;
  [other: string]: any;
}

export interface BackupStatus {
  phase?: BackupPhase | string;
  errors?: number;
  warnings?: number;
  startTimestamp?: string;
  completionTimestamp?: string;
  expiration?: string;
  version?: number;
  formatVersion?: string;
  validationErrors?: string[];
  failureReason?: string;
  progress?: {
    totalItems?: number;
    itemsBackedUp?: number;
  };
  [other: string]: any;
}

/**
 * Resource classes.
 *
 * Backup, Restore and Schedule are namespaced (they live in Velero's install
 * namespace). BackupStorageLocation and VolumeSnapshotLocation are namespaced
 * too — Velero puts everything in one namespace rather than using
 * cluster-scoped resources.
 */
export const Backup = makeCustomResourceClass({
  apiInfo: [{ group: VELERO_GROUP, version: VELERO_VERSION }],
  kind: 'Backup',
  pluralName: 'backups',
  singularName: 'backup',
  isNamespaced: true,
});

export const Restore = makeCustomResourceClass({
  apiInfo: [{ group: VELERO_GROUP, version: VELERO_VERSION }],
  kind: 'Restore',
  pluralName: 'restores',
  singularName: 'restore',
  isNamespaced: true,
});

export const Schedule = makeCustomResourceClass({
  apiInfo: [{ group: VELERO_GROUP, version: VELERO_VERSION }],
  kind: 'Schedule',
  pluralName: 'schedules',
  singularName: 'schedule',
  isNamespaced: true,
});

export const BackupStorageLocation = makeCustomResourceClass({
  apiInfo: [{ group: VELERO_GROUP, version: VELERO_VERSION }],
  kind: 'BackupStorageLocation',
  pluralName: 'backupstoragelocations',
  singularName: 'backupstoragelocation',
  isNamespaced: true,
});
