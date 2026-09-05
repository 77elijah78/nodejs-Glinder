const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');

const { PORT, CORS_ORIGIN } = require('./config/keys');
const connectDB = require('./config/db');
const sessionMiddleware = require('./sessions/sessions');
const { startWebSocketServer } = require('./services/webSocketService');
const scheduleRunner = require('./services/scheduleRunner');
const requestLogger = require('./middleware/requestLogger');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const server = http.createServer(app);

app.disable('x-powered-by');
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            connectSrc: ["'self'", 'ws:', 'wss:'],
            imgSrc: ["'self'", 'data:']
        }
    },
    crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(cors({
    origin: CORS_ORIGIN,
    exposedHeaders: ['x-auth-token']
}));
app.use(express.json());
app.use(requestLogger);
app.use(sessionMiddleware);

app.use('/api', require('./routes/authRoutes'));
app.use('/api', require('./routes/authExtras'));
app.use('/api/auth', require('./routes/userRoutes'));
app.use('/api/auth', require('./routes/accountRoutes'));
app.use('/api/auth', require('./routes/adminRoutes'));
app.use('/api/auth', require('./routes/passwordResetRoutes'));
app.use('/api/users', require('./routes/searchRoutes'));
app.use('/api', require('./routes/healthRoutes'));
app.use('/api/db', require('./routes/dbRoutes'));
app.use('/api/db', require('./routes/deviceRoutes'));
app.use('/api/db', require('./routes/deviceShareRoutes'));
app.use('/api/db', require('./routes/groupRoutes'));
app.use('/api/db', require('./routes/sceneRoutes'));
app.use('/api/db', require('./routes/scheduleRoutes'));
app.use('/api/db', require('./routes/backupRoutes'));
app.use('/api/db', require('./routes/firmwareRoutes'));
app.use('/api/db', require('./routes/locationRoutes'));
app.use('/api/db', require('./routes/supportRoutes'));
app.use('/api/db', require('./routes/deviceNoteRoutes'));
app.use('/api/db', require('./routes/temperatureRoutes'));
app.use('/api', require('./routes/syncRoutes'));
app.use('/api', require('./routes/activityRoutes'));
app.use('/api', require('./routes/notificationRoutes'));
app.use('/api/ws', require('./routes/wsRoutes'));

app.use(notFound);
app.use(errorHandler);

(async () => {
    try {
        await connectDB();
        startWebSocketServer(server);
        scheduleRunner.start();
        server.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Failed to start server:', err.message);
        process.exit(1);
    }
})();

const shutdown = (signal) => {
    console.log(`\n${signal} received, shutting down...`);
    scheduleRunner.stop();
    server.close(() => {
        mongoose.connection.close(false, () => {
            console.log('HTTP and DB connections closed');
            process.exit(0);
        });
    });
    setTimeout(() => process.exit(1), 10000).unref();
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
