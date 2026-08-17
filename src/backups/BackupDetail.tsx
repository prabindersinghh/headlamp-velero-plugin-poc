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

import {
  Loader,
  NameValueTable,
  SectionBox,
  SectionHeader,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { useParams } from 'react-router-dom';
import { Backup } from '../resources';
import { BackupPhaseLabel, countLabel, formatProgress, formatTimestamp, joinOrAll } from './shared';

/**
 * Backup detail view.
 *
 * Split into spec (what was asked for) and status (what happened), because
 * that is the distinction a user is trying to make when a backup did not do
 * what they expected. `validationErrors` and `failureReason` are surfaced only
 * when Velero set them, so a healthy backup does not show empty error slots.
 */
export function BackupDetail() {
  const { namespace, name } = useParams<{ namespace: string; name: string }>();
  const [backup, error] = Backup.useGet(name, namespace);

  if (error) {
    return (
      <SectionBox title="Backup">
        <p>Failed to load backup {name}: {error.message}</p>
      </SectionBox>
    );
  }

  if (!backup) {
    return <Loader title={`Loading backup ${name}`} />;
  }

  const spec = backup.jsonData?.spec ?? {};
  const status = backup.jsonData?.status ?? {};

  const statusRows: { name: string; value: React.ReactNode }[] = [
    { name: 'Phase', value: <BackupPhaseLabel phase={status.phase} /> },
    { name: 'Errors', value: countLabel(status.errors, 'error') },
    { name: 'Warnings', value: countLabel(status.warnings, 'warning') },
    { name: 'Started', value: formatTimestamp(status.startTimestamp) },
    { name: 'Completed', value: formatTimestamp(status.completionTimestamp) },
    { name: 'Expires', value: formatTimestamp(status.expiration) },
    { name: 'Progress', value: formatProgress(status.progress) },
  ];

  if (status.failureReason) {
    statusRows.push({ name: 'Failure reason', value: status.failureReason });
  }
  if (status.validationErrors?.length) {
    statusRows.push({
      name: 'Validation errors',
      value: (
        <ul style={{ margin: 0, paddingInlineStart: '1.2em' }}>
          {status.validationErrors.map((err: string) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      ),
    });
  }

  return (
    <>
      <SectionBox
        title={<SectionHeader title={`Backup: ${backup.metadata.name}`} />}
        backLink="/velero/backups"
      >
        <NameValueTable
          rows={[
            { name: 'Name', value: backup.metadata.name },
            { name: 'Namespace', value: backup.metadata.namespace },
            { name: 'Created', value: formatTimestamp(backup.metadata.creationTimestamp) },
          ]}
        />
      </SectionBox>

      <SectionBox title="Status">
        <NameValueTable rows={statusRows} />
      </SectionBox>

      <SectionBox title="Spec">
        <NameValueTable
          rows={[
            { name: 'Included namespaces', value: joinOrAll(spec.includedNamespaces) },
            {
              name: 'Excluded namespaces',
              value: spec.excludedNamespaces?.length ? spec.excludedNamespaces.join(', ') : '-',
            },
            { name: 'Storage location', value: spec.storageLocation ?? '-' },
            {
              name: 'Volume snapshot locations',
              value: spec.volumeSnapshotLocations?.length
                ? spec.volumeSnapshotLocations.join(', ')
                : '-',
            },
            { name: 'TTL', value: spec.ttl ?? '-' },
            {
              name: 'Snapshot volumes',
              value: spec.snapshotVolumes === undefined ? '-' : String(spec.snapshotVolumes),
            },
            {
              name: 'Include cluster resources',
              value:
                spec.includeClusterResources === undefined
                  ? '-'
                  : String(spec.includeClusterResources),
            },
          ]}
        />
      </SectionBox>
    </>
  );
}

export default BackupDetail;
