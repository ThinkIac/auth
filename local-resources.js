import { createHash } from 'node:crypto';
import { getProxy } from 'logos';
import { decodePolicy } from './local-access.js';
import { accessDenied } from './local-context.js';

const key = (pkg, id) => createHash('sha256').update(JSON.stringify([pkg, id])).digest('hex');
export function resourceAccess(packageName, resourceId, kind) {
  const row = getProxy('auth').localResource?.[key(packageName, resourceId)];
  return { id: resourceId, kind, ownerId: row?.ownerId || null, sharedGroupIds: row?.sharedGroupIds || '[]', executionSubjectId: row?.executionSubjectId || null };
}
export async function bindResourceExecutor(context, packageName, resourceId, kind = 'campaign') {
  const resource = resourceAccess(packageName, resourceId, kind);
  context.require(kind === 'workflow' ? 'enable' : 'campaigns.start', resource);
  const id = key(packageName, resourceId);
  let row = context.db.localResource[id];
  if (!row) {
    await context.db.localResource.push({ id, packageName, resourceId, kind, sharedGroupIds: '[]' });
    row = context.db.localResource[id];
  }
  await context.db.permissionAudit.push({ actorId:context.user.id, action:'local.execution.bind', resourceId, before:row.executionSubjectId || row.ownerId, after:context.user.id });
  row.executionSubjectId = context.user.id;
}
export async function ownResource(context, packageName, resourceId, kind) {
  const table = context.db.localResource;
  const id = key(packageName, resourceId);
  if (table[id]) accessDenied();
  await table.push({ id, packageName, resourceId, kind, ownerId: context.user.id, sharedGroupIds: '[]' });
  return resourceAccess(packageName, resourceId, kind);
}
export async function shareResource(context, packageName, resource, groupIds) {
  context.require('share', resource);
  if (!Array.isArray(groupIds) || groupIds.some(id => typeof id !== 'string' || !context.db.permissionGroup[id]?.localPolicy || context.db.permissionGroup[id].administrative)) accessDenied();
  // Sharing changes visibility only; destination roles still need their own
  // package/action grants. It never copies the sharer's permissions.
  const id = key(packageName, resource.id);
  const before = decodePolicy(resource.sharedGroupIds);
  const values = { packageName, resourceId: resource.id, kind: resource.kind, ownerId: resource.ownerId, sharedGroupIds: JSON.stringify([...new Set(groupIds)]) };
  await context.db.permissionAudit.push({ actorId: context.user.id, action: 'local.resource.share', resourceId: resource.id, before: JSON.stringify(before), after: values.sharedGroupIds });
  if (context.db.localResource[id]) Object.assign(context.db.localResource[id], values);
  else await context.db.localResource.push({ id, ...values });
  return { success: true };
}
