const test = require('node:test');
const assert = require('node:assert/strict');

const { broadcastTo, broadcastAll, onlineCount } = require('../Server/services/wsBroadcast');

test('onlineCount returns a non-negative integer', () => {
    const count = onlineCount();
    assert.ok(Number.isInteger(count), 'onlineCount should return an integer');
    assert.ok(count >= 0, 'onlineCount should not be negative');
});

test('broadcastTo returns 0 when client has no sockets', () => {
    const sent = broadcastTo('nonexistent-client-id-12345', { hello: 'world' });
    assert.equal(sent, 0);
});

test('broadcastAll returns 0 when no sockets connected', () => {
    const sent = broadcastAll({ hello: 'all' });
    assert.equal(sent, 0);
});

test('broadcastTo accepts string payload', () => {
    const sent = broadcastTo('nonexistent-client-id-12345', 'plain text');
    assert.equal(sent, 0);
});

test('broadcastAll accepts string payload', () => {
    const sent = broadcastAll('plain text');
    assert.equal(sent, 0);
});
