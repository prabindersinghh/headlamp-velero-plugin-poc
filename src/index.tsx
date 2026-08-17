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
 * Velero plugin registration.
 *
 * Structure follows the Flux plugin: resource classes in one module, one
 * module per view, and all registration here so the plugin's surface is
 * readable in a single file.
 */

import {
  registerRoute,
  registerSidebarEntry,
  registerSidebarEntryFilter,
} from '@kinvolk/headlamp-plugin/lib';
import BackupDetail from './backups/BackupDetail';
import BackupList from './backups/BackupList';
import { useVeleroInstalled } from './useVeleroInstalled';

registerSidebarEntry({
  parent: null,
  name: 'velero',
  label: 'Velero',
  url: '/velero/backups',
  icon: 'mdi:backup-restore',
});

registerSidebarEntry({
  parent: 'velero',
  name: 'velero-backups',
  label: 'Backups',
  url: '/velero/backups',
});

registerRoute({
  path: '/velero/backups',
  sidebar: 'velero-backups',
  name: 'velero-backups',
  exact: true,
  component: () => <BackupList />,
});

registerRoute({
  path: '/velero/backups/:namespace/:name',
  sidebar: 'velero-backups',
  name: 'velero-backup-detail',
  exact: true,
  component: () => <BackupDetail />,
});

/**
 * Hide the Velero section on clusters where Velero is not installed, rather
 * than showing a section whose only content is an empty table. The check is on
 * the presence of the Backup CRD, so it costs one API call and is cached by
 * Headlamp's query layer.
 */
registerSidebarEntryFilter(entry => {
  if (entry.name !== 'velero' && entry.name !== 'velero-backups') {
    return entry;
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useVeleroInstalled() ? entry : null;
});
