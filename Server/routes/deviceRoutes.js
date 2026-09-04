const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Device = require('../models/deviceModel');
const ActivityLog = require('../models/activityLogModel');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

router.get('/devices', asyncHandler(async (req, res) => {
    const devices = await Device.find({ ownerId: req.userId }).sort({ createdAt: -1 });
    res.json(devices);
}));

router.post('/devices', asyncHandler(async (req, res) => {
    const { buttonId, name, type, state } = req.body;
    if (!buttonId) throw new ApiError(400, 'buttonId is required');

    try {
        const device = await Device.create({
            ownerId: req.userId,
            buttonId,
            name: name || '',
            type: type || 'switch',
            state: typeof state === 'number' ? state : 0
        });
        res.status(201).json(device);
    } catch (err) {
        if (err.code === 11000) throw new ApiError(409, 'Device with this buttonId already exists');
        throw err;
    }
}));

router.patch('/devices/:buttonId', asyncHandler(async (req, res) => {
    const updates = {};
    ['name', 'type', 'state', 'online'].forEach((k) => {
        if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (req.body.online === true) updates.lastSeen = new Date();

    const device = await Device.findOneAndUpdate(
        { ownerId: req.userId, buttonId: req.params.buttonId },
        updates,
        { new: true }
    );
    if (!device) throw new ApiError(404, 'Device not found');
    res.json(device);
}));

router.delete('/devices/:buttonId', asyncHandler(async (req, res) => {
    const device = await Device.findOneAndDelete({
        ownerId: req.userId,
        buttonId: req.params.buttonId
    });
    if (!device) throw new ApiError(404, 'Device not found');
    res.json({ message: 'Device removed', buttonId: device.buttonId });
}));

router.post('/devices/:buttonId/toggle', asyncHandler(async (req, res) => {
    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const nextState = device.state ? 0 : 1;
    device.state = nextState;
    device.lastSeen = new Date();
    await device.save();

    await ActivityLog.create({
        ownerId: req.userId,
        type: 'device.toggle',
        target: device.buttonId,
        metadata: { state: nextState, source: 'toggle' }
    }).catch(() => {});

    res.json({ buttonId: device.buttonId, state: nextState });
}));

router.get('/devices/:buttonId/history', asyncHandler(async (req, res) => {
    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const logs = await ActivityLog.find({
        ownerId: req.userId,
        target: device.buttonId
    }).sort({ createdAt: -1 }).limit(limit);

    res.json({ buttonId: device.buttonId, count: logs.length, items: logs });
}));

router.post('/devices/bulk', asyncHandler(async (req, res) => {
    const ops = Array.isArray(req.body.devices) ? req.body.devices : null;
    if (!ops) throw new ApiError(400, 'devices must be an array');

    const results = { created: 0, updated: 0, failed: 0, errors: [] };
    for (const d of ops) {
        if (!d || !d.buttonId) {
            results.failed += 1;
            results.errors.push({ reason: 'buttonId missing' });
            continue;
        }
        try {
            const doc = await Device.findOneAndUpdate(
                { ownerId: req.userId, buttonId: d.buttonId },
                {
                    $set: {
                        name: d.name || '',
                        type: d.type || 'switch',
                        state: typeof d.state === 'number' ? d.state : 0,
                        online: !!d.online
                    }
                },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );
            if (doc.createdAt.getTime() === doc.updatedAt.getTime()) {
                results.created += 1;
            } else {
                results.updated += 1;
            }
        } catch (err) {
            results.failed += 1;
            results.errors.push({ buttonId: d.buttonId, reason: err.message });
        }
    }
    res.json(results);
}));

module.exports = router;
