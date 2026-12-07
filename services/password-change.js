import { verifyPasswordAsync } from '../password-async.js';
import { manageUserCommand } from './local-users.js';

// Minimum password length, shared with the initial-admin provisioning
// (services/local-users.js) and the Desktop profile creation form.
export const MIN_PASSWORD_LENGTH = 12;

export function validateNewPassword(password) {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
        return { valid: false, reason: `The new password must contain at least ${MIN_PASSWORD_LENGTH} characters.` };
    }
    return { valid: true };
}

/**
 * Change a user's local password.
 *
 * Generic capability: any client can use it (HTTP route, package command).
 *
 * - Self-service: the actor changes their own password and must prove the
 *   current password.
 * - Operator reset: an admin (HTTP) or a local operator (CLI, no session
 *   actor) changes another user's password without the current password.
 *
 * The password itself is never stored or logged in plaintext: hashing,
 * session revocation and the audit entry are delegated to
 * manageUserCommand, which already does all three.
 */
export async function changeUserPassword(db, { targetUserId, actorUserId, currentPassword, newPassword, operatorReset = false } = {}) {
    const target = targetUserId ? db.user[targetUserId] : null;
    if (!target) throw Object.assign(new Error('User not found.'), { status: 404 });
    const checked = validateNewPassword(newPassword);
    if (!checked.valid) throw Object.assign(new Error(checked.reason), { status: 400 });
    const isSelf = !!actorUserId && actorUserId === target.id;
    if (!operatorReset) {
        if (!isSelf) throw Object.assign(new Error('Permission denied.'), { status: 403 });
        if (!target.password) throw Object.assign(new Error('This account has no local password to change.'), { status: 400 });
        if (typeof currentPassword !== 'string' || !currentPassword) throw Object.assign(new Error('The current password is required.'), { status: 400 });
        if (!await verifyPasswordAsync(currentPassword, target.password)) throw Object.assign(new Error('The current password is incorrect.'), { status: 400 });
    }
    return manageUserCommand(db, 'update', { AUTH_USER_ID: target.id, AUTH_USER_PASSWORD: newPassword });
}
