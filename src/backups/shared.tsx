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

/** Presentation helpers shared by the Backup list and detail views. */

import { StatusLabel } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { backupPhaseStatus } from '../resources';

/** Renders a Velero backup phase as a colour-coded StatusLabel. */
export function BackupPhaseLabel({ phase }: { phase?: string }) {
  if (!phase) {
    return <span>-</span>;
  }
  return <StatusLabel status={backupPhaseStatus(phase)}>{phase}</StatusLabel>;
}

/**
 * Renders an error/warning count. Zero is rendered plainly so a healthy backup
 * is not a wall of coloured labels; any non-zero count is highlighted.
 */
export function countLabel(count: number | undefined, kind: 'error' | 'warning') {
  const value = count ?? 0;
  if (value === 0) {
    return <span>0</span>;
  }
  return <StatusLabel status={kind}>{value}</StatusLabel>;
}

/**
 * Renders an included-namespaces list. Velero treats an empty
 * `includedNamespaces` as "everything", which is the single most
 * misread field in a backup spec, so it is spelled out.
 */
export function joinOrAll(namespaces?: string[]): string {
  if (!namespaces || namespaces.length === 0) {
    return '* (all namespaces)';
  }
  return namespaces.join(', ');
}

/** Formats an RFC3339 timestamp for display, leaving unset values as '-'. */
export function formatTimestamp(timestamp?: string): string {
  if (!timestamp) {
    return '-';
  }
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) {
    return timestamp;
  }
  return parsed.toLocaleString();
}

/** Renders `status.progress` as "itemsBackedUp / totalItems", when present. */
export function formatProgress(progress?: { totalItems?: number; itemsBackedUp?: number }): string {
  if (!progress || progress.totalItems === undefined) {
    return '-';
  }
  return `${progress.itemsBackedUp ?? 0} / ${progress.totalItems}`;
}
