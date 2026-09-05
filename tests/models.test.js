const test = require('node:test');
const assert = require('node:assert/strict');

const { parseCron, nextRun } = require('../Server/utils/cron');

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
    assert.equal(require('../Server/utils/cron').matches(expr, now), true);
});

test('matches: rejects mismatched minute', () => {
    const now = new Date();
    const expr = `${(now.getMinutes() + 1) % 60} * * * *`;
    assert.equal(require('../Server/utils/cron').matches(expr, now), false);
});

test('verificationStore: set, get, consume, remove, ttl', () => {
    const verificationStore = require('../Server/services/verificationStore');
    verificationStore.remove('+15552000');
    verificationStore.set('+15552000', { code: '111111', firstName: 'a', lastName: 'b', password: 'p' });
    const got = verificationStore.get('+15552000');
    assert.equal(got.code, '111111');
    const consumed = verificationStore.consume('+15552000');
    assert.equal(consumed.attempts, 1);
    verificationStore.remove('+15552000');
    assert.equal(verificationStore.get('+15552000'), undefined);
    assert.ok(verificationStore.ttlMs() > 0);
});

test('verificationStore: set throws on rapid resend', () => {
    const verificationStore = require('../Server/services/verificationStore');
    const phone = '+15552001';
    verificationStore.remove(phone);
    verificationStore.set(phone, { code: '1', firstName: 'a', lastName: 'b', password: 'p' });
    assert.throws(() => verificationStore.set(phone, { code: '2' }));
    verificationStore.remove(phone);
});
