// Local accounts are additive: legacy commercial identities keep their flow.
// No permission cache: revocation is visible at the next operation.
export const isLocalUser = user => user?.accountType === 'local';
export const decodePolicy = value => {
  try { return typeof value === 'string' ? JSON.parse(value) : value || {}; } catch { return {}; }
};
export function localGroups(db, user) {
  return (db.permissionMembership?.query({ userId: user.id }) || [])
    .map(m => db.permissionGroup?.[m.groupId])
    .filter(g => g && g.active !== false && g.active !== 0 && !g.administrative && g.localPolicy);
}
export function registrationGroup(db) {
  const id = db.localAccessPolicy?.installation?.defaultGroupId;
  const group = id && db.permissionGroup?.[id];
  return group && group.active !== false && group.active !== 0 && !group.administrative && group.localPolicy ? group : null;
}
export function validateLocalRole(input, apps) {
  if (!input || !Array.isArray(input.apps)) throw new Error('Informe os apps do cargo.');
  const rules = input.apps.map(rule => {
    const app = apps.find(app => app.id === rule.id);
    if (!app || !Array.isArray(rule.actions) || rule.actions.some(a => !app.actions.includes(a))) throw new Error('App ou ação indisponível para acesso restrito.');
    if (!['own', 'shared', 'installation'].includes(rule.scope)) throw new Error('Escopo inválido.');
    if (rule.effect && !['allow', 'deny'].includes(rule.effect)) throw new Error('Efeito inválido.');
    if (rule.resourceIds !== undefined && (!Array.isArray(rule.resourceIds) || !rule.resourceIds.length || rule.resourceIds.length > 1000 || rule.resourceIds.some(id => typeof id !== 'string' || !id.trim() || id === '*' || id.length > 200))) throw new Error('Selecione recursos válidos ou todos os recursos.');
    return { id: app.id, actions: [...new Set(rule.actions)], scope: rule.scope, effect: rule.effect || 'allow', ...(rule.resourceIds === undefined ? {} : { resourceIds: [...new Set(rule.resourceIds)] }) };
  });
  const desktop = input.desktop === true;
  const landing = String(input.landing || '');
  if (landing && !(landing === 'desktop' ? desktop : rules.some(r => r.id === landing && r.effect === 'allow' && r.actions.includes('read')))) throw new Error('Tela inicial precisa ser autorizada pelo cargo.');
  return { apps: rules, desktop, landing };
}
export function localDecision({ db, user, apps, packageName, action = 'read', resource }) {
  if (!user || user.disabled) return false;
  if (user.role === 'admin') return true;
  if (!isLocalUser(user) || !apps.some(app => app.id === packageName && app.actions.includes(action))) return false;
  const groups = localGroups(db, user);
  const grants = [
    ...(db.permissionGrant?.query({ subjectType: 'user', subjectId: user.id }) || []),
    ...groups.flatMap(g => db.permissionGrant?.query({ subjectType: 'group', subjectId: g.id }) || []),
  ];
  if (grants.some(g => g.effect === 'deny' && [`${packageName}.access`, `${packageName}.${action}`].includes(g.permission)
    && (!g.resourceId || g.resourceId === '*' || g.resourceId === resource?.id))) return false;
  const rules = groups.flatMap(g => (decodePolicy(g.localPolicy).apps || []).filter(r => r.id === packageName && r.actions?.includes(action)).map(r => ({ ...r, groupId: g.id })));
  const matchesResource = r => r.resourceIds === undefined || (Array.isArray(r.resourceIds) && r.resourceIds.includes(resource?.id));
  if (rules.some(r => r.effect === 'deny' && matchesResource(r))) return false;
  return rules.some(r => {
    if (r.effect === 'deny') return false;
    if (resource === undefined) return true; // package/action discovery only
    if (!matchesResource(r)) return false;
    if (r.scope === 'installation') return true;
    if (r.scope === 'own') return resource?.ownerId === user.id;
    const shared = decodePolicy(resource?.sharedGroupIds || '[]');
    return r.scope === 'shared' && Array.isArray(shared) && shared.includes(r.groupId);
  });
}
export function localDesktop(db, user) {
  return !user?.disabled && (user?.role === 'admin' || localGroups(db, user).some(g => decodePolicy(g.localPolicy).desktop === true));
}
export function localDestination({ db, user, apps }) {
  const allowed = apps.filter(app => localDecision({ db, user, apps, packageName: app.id }));
  const primary = localGroups(db, user).find(g => g.id === user.primaryGroupId);
  for (const candidate of [user.localLanding, decodePolicy(primary?.localPolicy).landing]) {
    if (candidate === 'desktop' && localDesktop(db, user)) return '/view/desktop/Index';
    const app = allowed.find(app => app.id === candidate);
    if (app) return app.path;
  }
  return localDesktop(db, user) ? '/view/desktop/Index' : allowed[0]?.path || '/view/auth/LocalHome';
}
