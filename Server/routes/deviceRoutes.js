const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Device = require('../models/deviceModel');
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

module.exports = router;
