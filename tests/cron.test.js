const test = require('node:test');
const assert = require('node:assert/strict');

const { parseCron, nextRun, matches } = require('../Server/utils/cron');
const passwordResetStore = require('../Server/services/passwordResetStore');

test('parseCron: every minute', () => {
    const c = parseCron('* * * * *');
    assert.equal(c.minute.length, 60);
    assert.equal(c.hour.length, 24);
});

test('parseCron: step syntax', () => {
    const c = parseCron('*/15 * * * *');
    assert.deepEqual(c.minute, [0, 15, 30, 45]);
});

test('parseCron: ranges and lists', () => {
    const c = parseCron('0 9-11,14 * * *');
    assert.deepEqual(c.hour, [9, 10, 11, 14]);
});

test('parseCron: throws on bad input', () => {
    assert.throws(() => parseCron('not a cron'));
    assert.throws(() => parseCron('60 * * * *'));
    assert.throws(() => parseCron('0 99 * * *'));
});

test('nextRun: returns a Date in the future', () => {
    const now = new Date('2025-01-01T10:00:00Z');
    const next = nextRun('0 12 * * *', now);
    assert.ok(next instanceof Date);
    assert.ok(next.getTime() > now.getTime());
});

test('matches: detects current minute', () => {
    const now = new Date();
    const expr = `${now.getMinutes()} ${now.getHours()} * * *`;
    assert.equal(matches(expr, now), true);
});

test('matches: rejects mismatched minute', () => {
    const now = new Date();
    const expr = `${(now.getMinutes() + 1) % 60} * * * *`;
    assert.equal(matches(expr, now), false);
});

test('passwordResetStore: set generates a code, consume validates it', () => {
    const phone = '+15550010';
    const code = passwordResetStore.set(phone);
    assert.equal(typeof code, 'string');
    assert.equal(code.length, 6);

    assert.equal(passwordResetStore.consume(phone, '000000').ok, false);
    const r = passwordResetStore.consume(phone, code);
    assert.equal(r.ok, true);
});

test('passwordResetStore: cooldown blocks rapid resend', () => {
    const phone = '+15550011';
    const first = passwordResetStore.set(phone);
    assert.throws(() => passwordResetStore.set(phone));
    passwordResetStore.remove(phone);
});
