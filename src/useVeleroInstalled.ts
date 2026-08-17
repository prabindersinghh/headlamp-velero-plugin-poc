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

import { K8s } from '@kinvolk/headlamp-plugin/lib';

const BACKUP_CRD = 'backups.velero.io';

/**
 * Reports whether Velero's Backup CRD exists on the current cluster.
 *
 * Used to gate the sidebar section. While the lookup is in flight this returns
 * false, so the entry appears once Velero is confirmed rather than flashing in
 * and back out on clusters without it.
 */
export function useVeleroInstalled(): boolean {
  const [crd] = K8s.ResourceClasses.CustomResourceDefinition.useGet(BACKUP_CRD);
  return !!crd;
}

export default useVeleroInstalled;
