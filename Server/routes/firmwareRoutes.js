const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Firmware = require('../models/firmwareModel');
const Device = require('../models/deviceModel');
const verifyToken = require('../middleware/authMiddleware');
const { broadcastTo } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.get('/devices/:buttonId/firmware', asyncHandler(async (req, res) => {
    const fw = await Firmware.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!fw) return res.json({ status: 'idle', progress: 0, currentVersion: '', latestVersion: '' });
    res.json(fw);
}));

router.post('/devices/:buttonId/firmware/check', asyncHandler(async (req, res) => {
    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const fw = await Firmware.findOneAndUpdate(
        { ownerId: req.userId, buttonId: device.buttonId },
        {
            latestVersion: req.body.latestVersion || fw?.latestVersion || '',
            status: 'idle',
            progress: 0,
            log: 'Checked for update'
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(fw);
}));

router.post('/devices/:buttonId/firmware/update', asyncHandler(async (req, res) => {
    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const target = req.body.targetVersion;
    if (!target) throw new ApiError(400, 'targetVersion is required');

    const fw = await Firmware.findOneAndUpdate(
        { ownerId: req.userId, buttonId: device.buttonId },
        {
            latestVersion: target,
            status: 'updating',
            progress: 0,
            log: `Update started to ${target}`
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(fw);
}));

router.post('/devices/:buttonId/firmware/progress', asyncHandler(async (req, res) => {
    const { progress, status, log } = req.body;
    if (progress !== undefined && (progress < 0 || progress > 100)) {
        throw new ApiError(400, 'progress must be between 0 and 100');
    }

    const updates = {};
    if (progress !== undefined) updates.progress = progress;
    if (status) updates.status = status;
    if (log) updates.log = log;

    const fw = await Firmware.findOneAndUpdate(
        { ownerId: req.userId, buttonId: req.params.buttonId },
        updates,
        { new: true }
    );
    if (!fw) throw new ApiError(404, 'Firmware record not found');

    if (status === 'completed') {
        fw.currentVersion = fw.latestVersion;
        await fw.save();
    }

    broadcastTo(req.userId, {
        type: 'firmware.progress',
        data: { buttonId: req.params.buttonId, progress: fw.progress, status: fw.status, log: fw.log }
    });

    res.json(fw);
}));

module.exports = router;
