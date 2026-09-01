const express = require('express');
const mongoose = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.get('/health', asyncHandler(async (req, res) => {
    const dbState = mongoose.connection.readyState; // 0 disconnected, 1 connected, 2 connecting, 3 disconnecting
    const ok = dbState === 1;
    res.status(ok ? 200 : 503).json({
        status: ok ? 'ok' : 'degraded',
        db: dbState,
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
}));

router.get('/version', (req, res) => {
    res.json({
        name: 'nodejs-glinder',
        version: process.env.npm_package_version || '1.0.0',
        node: process.version
    });
});

module.exports = router;
