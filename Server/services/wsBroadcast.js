const WebSocket = require('ws');

const clients = require('../services/webSocketService').clients;

const broadcastTo = (clientId, payload) => {
    const sockets = clients.get(clientId);
    if (!sockets || sockets.length === 0) return 0;

    const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
    let sent = 0;
    for (const socket of sockets) {
        if (socket.readyState === WebSocket.OPEN) {
            socket.send(data);
            sent += 1;
        }
    }
    return sent;
};

const broadcastAll = (payload) => {
    let sent = 0;
    for (const sockets of clients.values()) {
        for (const socket of sockets) {
            if (socket.readyState === WebSocket.OPEN) {
                socket.send(typeof payload === 'string' ? payload : JSON.stringify(payload));
                sent += 1;
            }
        }
    }
    return sent;
};

const onlineCount = () => {
    let count = 0;
    for (const sockets of clients.values()) count += sockets.length;
    return count;
};

module.exports = { broadcastTo, broadcastAll, onlineCount };
