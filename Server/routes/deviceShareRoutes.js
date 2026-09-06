const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Device = require('../models/deviceModel');
const DeviceShare = require('../models/deviceShareModel');
const User = require('../models/userModel');
const Notification = require('../models/notificationModel');
const verifyToken = require('../middleware/authMiddleware');
const { broadcastTo } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.post('/devices/:buttonId/share', asyncHandler(async (req, res) => {
    const { phoneNumber, clientId, permission } = req.body;
    if (!phoneNumber && !clientId) {
        throw new ApiError(400, 'phoneNumber or clientId is required');
    }

    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const target = phoneNumber
        ? await User.findOne({ phoneNumber })
        : await User.findOne({ clientId });
    if (!target) throw new ApiError(404, 'Target user not found');
    if (target.clientId === req.userId) throw new ApiError(400, 'Cannot share with yourself');

    try {
        const share = await DeviceShare.findOneAndUpdate(
            { deviceId: device._id, sharedWithId: target.clientId },
            {
                $set: {
                    ownerId: req.userId,
                    permission: permission === 'control' ? 'control' : 'view'
                }
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        await Notification.create({
            ownerId: target.clientId,
            title: 'Device shared with you',
            body: `Device ${device.buttonId} was shared with ${permission === 'control' ? 'control' : 'view'} permission`,
            level: 'info',
            metadata: { deviceId: device._id, buttonId: device.buttonId, permission: share.permission }
        }).catch(() => {});

        broadcastTo(target.clientId, {
            type: 'device.shared',
            data: { buttonId: device.buttonId, permission: share.permission }
        });

        res.status(201).json(share);
    } catch (err) {
        if (err.code === 11000) throw new ApiError(409, 'Already shared');
        throw err;
    }
}));

router.get('/devices/:buttonId/shares', asyncHandler(async (req, res) => {
    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const shares = await DeviceShare.find({ deviceId: device._id });
    res.json(shares);
}));

router.delete('/devices/:buttonId/share/:clientId', asyncHandler(async (req, res) => {
    const device = await Device.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    const result = await DeviceShare.findOneAndDelete({
        deviceId: device._id,
        sharedWithId: req.params.clientId
    });
    if (!result) throw new ApiError(404, 'Share not found');
    res.json({ message: 'Share revoked' });
}));

router.get('/shared-with-me', asyncHandler(async (req, res) => {
    const shares = await DeviceShare.find({ sharedWithId: req.userId })
        .populate('deviceId')
        .sort({ createdAt: -1 });

    res.json(shares.filter((s) => s.deviceId).map((s) => ({
        permission: s.permission,
        device: s.deviceId,
        ownerId: s.ownerId
    })));
}));

module.exports = router;
