import { getProxy } from 'logos';
import { identityProvider } from './index.js';
import { localDecision } from './local-access.js';
import { localApps } from './local-catalog.js';

export function accessDenied() {
  throw Object.assign(new Error('Ação ou recurso não autorizado.'), { status: 403 });
}

// Resolve authority from the session on every operation, never from payloads.
export async function localContext(req, packageName) {
  const identity = await identityProvider.resolve(req);
  if (!identity || identity.session.delegatedSubject) accessDenied();
  if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
    try {
      if (!req.headers?.origin || new URL(req.headers.origin).host !== req.headers.host) accessDenied();
    } catch { accessDenied(); }
  }
  return subjectContext(identity.user.id, packageName);
}

export function subjectContext(userId, packageName) {
  const db = getProxy('auth');
  const user = db.user[userId];
  const can = (action, resource) => localDecision({ db, user: db.user[userId], apps: localApps(), packageName, action, resource });
  const require = (action, resource) => { if (!can(action, resource)) accessDenied(); };
  return { db, user, can, require };
}
