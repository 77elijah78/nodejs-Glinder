const express = require('express');
const http = require('http');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const dbRoutes = require('./routes/dbRoutes');
const sessionMiddleware = require('./sessions/sessions');
const {startWebSocketServer} = require('./services/webSocketService');
const connectDB = require('./config/db');


const app = express();
const server = http.createServer(app);
connectDB();
startWebSocketServer(server);


app.use(express.json());
app.use(cors({
    origin: '*',
    exposedHeaders: ['x-auth-token'],
  }));
app.use(sessionMiddleware);
app.use('/api', authRoutes);
app.use('/api/db', dbRoutes);



server.listen(3000, () => console.log("Server running on http://localhost:3000"));