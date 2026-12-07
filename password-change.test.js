import { beforeEach, expect, test } from 'vitest';
import { changeUserPassword, validateNewPassword, MIN_PASSWORD_LENGTH } from './services/password-change.js';
import { hashPasswordAsync, verifyPasswordAsync } from './password-async.js';

let db, rows, audit, sessions;

beforeEach(() => {
    rows = []; audit = []; sessions = [];
    const user = { all: () => rows, push: async data => { const item = { id: String(rows.length + 1), ...data }; rows.push(item); user[item.id] = item; return item; } };
    db = { user, permissionAudit: { push: async entry => audit.push(entry) }, session: { query: ({ userId }) => sessions.filter(s => s.userId === userId), delete: async id => { sessions.splice(sessions.findIndex(s => s.id === id), 1); } } };
});

async function createUser(password, role = 'user') {
    const user = await db.user.push({ name: 'alice', email: 'alice@example.test', username: 'alice', password: await hashPasswordAsync(password), role, emailVerified: true });
    return user;
}

test('self-service change requires the current password and revokes sessions', async () => {
    const user = await createUser('a long secure password');
    sessions.push({ id: 's1', userId: user.id });
    const changed = await changeUserPassword(db, { targetUserId: user.id, actorUserId: user.id, currentPassword: 'a long secure password', newPassword: 'another long password' });
    expect(changed.user).not.toHaveProperty('password');
    expect(await verifyPasswordAsync('another long password', rows[0].password)).toBe(true);
    expect(await verifyPasswordAsync('a long secure password', rows[0].password)).toBe(false);
    expect(sessions).toHaveLength(0);
    expect(JSON.stringify(audit)).not.toContain('another long password');
    expect(JSON.stringify(audit)).not.toContain('a long secure password');
});

test('wrong current password is rejected and the password is unchanged', async () => {
    const user = await createUser('a long secure password');
    sessions.push({ id: 's1', userId: user.id });
    await expect(changeUserPassword(db, { targetUserId: user.id, actorUserId: user.id, currentPassword: 'wrong password here', newPassword: 'another long password' })).rejects.toThrow(/incorrect/);
    expect(await verifyPasswordAsync('a long secure password', rows[0].password)).toBe(true);
    expect(sessions).toHaveLength(1);
});

test('a password shorter than the minimum is rejected', async () => {
    expect(MIN_PASSWORD_LENGTH).toBe(12);
    expect(validateNewPassword('short')).toEqual({ valid: false, reason: 'The new password must contain at least 12 characters.' });
    expect(validateNewPassword('a long secure password')).toEqual({ valid: true });
    const user = await createUser('a long secure password');
    await expect(changeUserPassword(db, { targetUserId: user.id, actorUserId: user.id, currentPassword: 'a long secure password', newPassword: 'too short' })).rejects.toThrow(/at least 12/);
    expect(await verifyPasswordAsync('a long secure password', rows[0].password)).toBe(true);
});

test('operator reset changes another user password without the current password', async () => {
    const user = await createUser('a long secure password');
    sessions.push({ id: 's1', userId: user.id });
    const changed = await changeUserPassword(db, { targetUserId: user.id, newPassword: 'another long password', operatorReset: true });
    expect(changed.user.id).toBe(user.id);
    expect(await verifyPasswordAsync('another long password', rows[0].password)).toBe(true);
    expect(sessions).toHaveLength(0);
});

test('changing another user password without operator reset is denied', async () => {
    const alice = await createUser('a long secure password');
    const bob = await db.user.push({ name: 'bob', email: 'bob@example.test', username: 'bob', password: await hashPasswordAsync('a long secure password'), role: 'user', emailVerified: true });
    await expect(changeUserPassword(db, { targetUserId: alice.id, actorUserId: bob.id, currentPassword: 'a long secure password', newPassword: 'another long password' })).rejects.toThrow(/Permission denied/);
    expect(await verifyPasswordAsync('a long secure password', rows[0].password)).toBe(true);
});

test('unknown user and missing current password are rejected', async () => {
    await expect(changeUserPassword(db, { targetUserId: '99', actorUserId: '99', currentPassword: 'whatever password', newPassword: 'another long password' })).rejects.toThrow(/not found/);
    const user = await createUser('a long secure password');
    await expect(changeUserPassword(db, { targetUserId: user.id, actorUserId: user.id, newPassword: 'another long password' })).rejects.toThrow(/current password is required/i);
});
