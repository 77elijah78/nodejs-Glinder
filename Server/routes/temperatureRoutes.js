const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const TemperatureLog = require('../models/temperatureLogModel');
const Notification = require('../models/notificationModel');
const verifyToken = require('../middleware/authMiddleware');
const { broadcastTo } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.get('/devices/:buttonId/temperature', asyncHandler(async (req, res) => {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const before = req.query.before ? new Date(req.query.before) : null;
    const query = { ownerId: req.userId, buttonId: req.params.buttonId };
    if (before && !isNaN(before.getTime())) query.createdAt = { $lt: before };

    const logs = await TemperatureLog.find(query).sort({ createdAt: -1 }).limit(limit);
    res.json({ buttonId: req.params.buttonId, count: logs.length, items: logs });
}));

router.post('/devices/:buttonId/temperature', asyncHandler(async (req, res) => {
    const { temperature, humidity, unit } = req.body;
    if (typeof temperature !== 'number') throw new ApiError(400, 'temperature must be a number');

    const log = await TemperatureLog.create({
        ownerId: req.userId,
        buttonId: req.params.buttonId,
        temperature,
        humidity: typeof humidity === 'number' ? humidity : null,
        unit: unit || 'C'
    });

    if (temperature >= 50) {
        Notification.create({
            ownerId: req.userId,
            title: 'High temperature alert',
            body: `Device ${req.params.buttonId} reported ${temperature}${unit || 'C'}`,
            level: 'error',
            metadata: { buttonId: req.params.buttonId, temperature, unit: unit || 'C' }
        }).catch(() => {});

        broadcastTo(req.userId, {
            type: 'temperature.alert',
            data: { buttonId: req.params.buttonId, temperature, unit: unit || 'C' }
        });
    }

    res.status(201).json(log);
}));

module.exports = router;
