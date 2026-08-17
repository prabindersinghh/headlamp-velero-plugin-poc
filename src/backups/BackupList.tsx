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

import { Link } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/components/common/Resource';
import { Backup } from '../resources';
import { BackupPhaseLabel, countLabel, formatTimestamp, joinOrAll } from './shared';

/**
 * Backup list view.
 *
 * The column set mirrors what `velero backup get` prints, because that is the
 * mental model a Velero user already has: name, phase, errors, warnings,
 * created, expires. Namespaces and storage location are added because they are
 * the two questions a UI can answer at a glance that the CLI makes you drill
 * into.
 */
export function BackupList() {
  return (
    <ResourceListView
      title="Velero Backups"
      resourceClass={Backup}
      columns={[
        {
          id: 'name',
          label: 'Name',
          getValue: (backup: any) => backup.metadata.name,
          render: (backup: any) => (
            <Link
              routeName="/velero/backups/:namespace/:name"
              params={{
                name: backup.metadata.name,
                namespace: backup.metadata.namespace,
              }}
            >
              {backup.metadata.name}
            </Link>
          ),
        },
        'namespace',
        {
          id: 'phase',
          label: 'Phase',
          // Sort and filter on the raw phase string, render the coloured label.
          getValue: (backup: any) => backup.jsonData?.status?.phase ?? '',
          render: (backup: any) => <BackupPhaseLabel phase={backup.jsonData?.status?.phase} />,
        },
        {
          id: 'errors',
          label: 'Errors',
          getValue: (backup: any) => backup.jsonData?.status?.errors ?? 0,
          render: (backup: any) => countLabel(backup.jsonData?.status?.errors, 'error'),
        },
        {
          id: 'warnings',
          label: 'Warnings',
          getValue: (backup: any) => backup.jsonData?.status?.warnings ?? 0,
          render: (backup: any) => countLabel(backup.jsonData?.status?.warnings, 'warning'),
        },
        {
          id: 'namespaces',
          label: 'Namespaces',
          getValue: (backup: any) => joinOrAll(backup.jsonData?.spec?.includedNamespaces),
        },
        {
          id: 'storageLocation',
          label: 'Storage location',
          getValue: (backup: any) => backup.jsonData?.spec?.storageLocation ?? '-',
        },
        {
          id: 'expiration',
          label: 'Expires',
          getValue: (backup: any) => formatTimestamp(backup.jsonData?.status?.expiration),
        },
        'age',
      ]}
    />
  );
}

export default BackupList;
