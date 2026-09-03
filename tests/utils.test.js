const test = require('node:test');
const assert = require('node:assert/strict');

const ApiError = require('../Server/utils/ApiError');
const asyncHandler = require('../Server/utils/asyncHandler');
const validate = require('../Server/utils/validate');
const { hashPassword, comparePassword } = require('../Server/services/passwordService');
const verificationStore = require('../Server/services/verificationStore');

test('ApiError sets statusCode and message', () => {
    const err = new ApiError(404, 'not here');
    assert.equal(err.statusCode, 404);
    assert.equal(err.message, 'not here');
    assert.equal(err.status, 'fail');
    assert.equal(err.isOperational, true);
});

test('ApiError sets status to error for 5xx', () => {
    const err = new ApiError(503, 'down');
    assert.equal(err.status, 'error');
});

test('asyncHandler resolves the inner promise', async () => {
    const handler = asyncHandler(async (req, res) => res.json({ ok: true }));
    const req = {};
    let sent;
    const res = {
        json: (body) => { sent = body; }
    };
    await handler(req, res, () => {});
    assert.deepEqual(sent, { ok: true });
});

test('asyncHandler forwards errors to next', async () => {
    const boom = new Error('boom');
    const handler = asyncHandler(async () => { throw boom; });
    let captured;
    await handler({}, {}, (e) => { captured = e; });
    assert.equal(captured, boom);
});

test('requireFields throws ApiError for missing fields', () => {
    assert.throws(() => validate.requireFields({ a: 1 }, ['a', 'b']), ApiError);
});

test('requireFields is silent when all fields present', () => {
    assert.doesNotThrow(() => validate.requireFields({ a: 1, b: 2 }, ['a', 'b']));
});

test('isString validates length and type', () => {
    assert.equal(validate.isString('hi', 2, 5), true);
    assert.equal(validate.isString('h', 2, 5), false);
    assert.equal(validate.isString(123, 2, 5), false);
});

test('isPhoneNumber accepts digits and common separators', () => {
    assert.equal(validate.isPhoneNumber('+1 (555) 010-2020'), true);
    assert.equal(validate.isPhoneNumber('abc'), false);
});

test('hashPassword + comparePassword roundtrip', async () => {
    const hash = await hashPassword('sup3r-secret');
    assert.notEqual(hash, 'sup3r-secret');
    assert.equal(await comparePassword('sup3r-secret', hash), true);
    assert.equal(await comparePassword('wrong', hash), false);
});

test('hashPassword rejects short passwords', async () => {
    await assert.rejects(() => hashPassword('123'), /at least 6/);
});

test('verificationStore: set, get, consume, remove, ttl', async () => {
    verificationStore.remove('+15550000');
    verificationStore.set('+15550000', { code: '111111', firstName: 'a', lastName: 'b', password: 'p' });
    const got = verificationStore.get('+15550000');
    assert.equal(got.code, '111111');
    const consumed = verificationStore.consume('+15550000');
    assert.equal(consumed.attempts, 1);
    verificationStore.remove('+15550000');
    assert.equal(verificationStore.get('+15550000'), undefined);
    assert.ok(verificationStore.ttlMs() > 0);
});

test('verificationStore: set throws on rapid resend', () => {
    const phone = '+15550001';
    verificationStore.remove(phone);
    verificationStore.set(phone, { code: '1', firstName: 'a', lastName: 'b', password: 'p' });
    assert.throws(() => verificationStore.set(phone, { code: '2' }));
    verificationStore.remove(phone);
});
