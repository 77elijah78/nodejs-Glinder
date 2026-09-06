const WebSocket = require("ws");
const jwt = require("jsonwebtoken");
const { SECRET_KEY } = require("../config/keys");
const updateDevices = require("./updateDevices");
const addDevices = require("./addDevices");
const removeDevices = require("./removeDevices");

const clients = new Map();

const startWebSocketServer = (server) => {
  const wss = new WebSocket.Server({ server });

  const heartbeat = setInterval(() => {
    wss.clients.forEach((socket) => {
      if (socket.isAlive === false) return socket.terminate();
      socket.isAlive = false;
      socket.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  wss.on("connection", (ws, req) => {
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    const userAgent = req.headers['user-agent'];
    ws.userAgent = userAgent
    ws.remoteAddress = req.socket.remoteAddress || null
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      ws.send(JSON.stringify({ error: "Unauthorized" }));
      console.log("Unauthorized user");
      ws.close();
      return;
    }

    try {
      const decoded = jwt.verify(token, SECRET_KEY);
      const clientId = decoded.clientId;
      if (!clients.has(clientId)) {
        clients.set(clientId, []);
      }
      clients.get(clientId).push(ws);
      console.log(`User ${decoded.clientId} connected`);


      ws.on("message", (message) => {
        let data;
        try {
          data = JSON.parse(message);
        } catch (err) {
          return ws.send(JSON.stringify({ error: "Invalid message format" }));
        }

        if (data.ack && data.ackId) {
          return;
        }

        const targetSockets = clients.get(data.targetId);
        if (!targetSockets || targetSockets.length === 0) {
          return ws.send(JSON.stringify({ error: "Target user not connected." }));
        }

        try {
          targetSockets.forEach((targetSocket) => {
            if (targetSocket.readyState !== WebSocket.OPEN) return;

            if (data.id) {
              targetSocket.send(JSON.stringify({ ack: true, ackId: data.id, from: decoded.clientId }));
            }

            if (data.payload && targetSocket.userAgent === 'insomnia/11.5.0') {
              const payload = data.payload;
              targetSocket.send(JSON.stringify(`${payload}`));
            }

            if (data.payload1 && targetSocket.userAgent === 'okhttp/4.12.0') {
              const payload = data.payload1;
              targetSocket.send(JSON.stringify(`${payload}`));

              const id = payload.split("FL=")[1].split("&")[0];
              const action = payload.split("A=")[1].split("#")[0];
              updateDevices(id, action, data.targetId);
            }

            if (data.addDevice) {
              addDevices(data.addDevice, data.targetId);
              targetSocket.send(JSON.stringify(`Device ${data.addDevice} added`));
            }

            if (data.removeDevice && targetSocket.userAgent === 'okhttp/4.12.0') {
              removeDevices(data.removeDevice, data.targetId);
              targetSocket.send(JSON.stringify(`Device ${data.removeDevice} removed`));
            }
          });
        } catch (error) {
          console.error("WebSocket message error:", error.message);
          ws.send(JSON.stringify({ error: "Failed to process message" }));
        }
      });

      ws.on('close', () => {
        const connections = clients.get(clientId) || [];
        const filtered = connections.filter(conn => conn !== ws);
        if (filtered.length > 0) {
          clients.set(clientId, filtered);
        } else {
          clients.delete(clientId);
        }
        console.log(`User ${clientId} disconnected`);
      });
    } catch (error) {
      ws.send(JSON.stringify({ error: "Invalid token" }));
      ws.close();
    }
  });
};

module.exports.startWebSocketServer = startWebSocketServer;
module.exports.clients = clients;