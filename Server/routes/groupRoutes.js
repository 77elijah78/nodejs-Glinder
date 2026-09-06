const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Group = require('../models/groupModel');
const Device = require('../models/deviceModel');
const { broadcastTo } = require('../services/wsBroadcast');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();
router.use(verifyToken);

router.get('/groups', asyncHandler(async (req, res) => {
    const groups = await Group.find({ ownerId: req.userId }).sort({ order: 1, name: 1 });
    res.json(groups);
}));

router.post('/groups', asyncHandler(async (req, res) => {
    const { name, icon, deviceIds, order } = req.body;
    if (!name) throw new ApiError(400, 'name is required');
    try {
        const group = await Group.create({
            ownerId: req.userId,
            name,
            icon: icon || 'home',
            deviceIds: Array.isArray(deviceIds) ? deviceIds : [],
            order: typeof order === 'number' ? order : 0
        });
        res.status(201).json(group);
    } catch (err) {
        if (err.code === 11000) throw new ApiError(409, 'A group with this name already exists');
        throw err;
    }
}));

router.patch('/groups/:id', asyncHandler(async (req, res) => {
    const updates = {};
    ['name', 'icon', 'deviceIds', 'order'].forEach((k) => {
        if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const group = await Group.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.userId },
        updates,
        { new: true }
    );
    if (!group) throw new ApiError(404, 'Group not found');
    res.json(group);
}));

router.delete('/groups/:id', asyncHandler(async (req, res) => {
    const group = await Group.findOneAndDelete({ _id: req.params.id, ownerId: req.userId });
    if (!group) throw new ApiError(404, 'Group not found');
    res.json({ message: 'Group removed', id: group._id });
}));

router.post('/groups/:id/devices', asyncHandler(async (req, res) => {
    const { buttonIds } = req.body;
    if (!Array.isArray(buttonIds)) throw new ApiError(400, 'buttonIds must be an array');

    const group = await Group.findOne({ _id: req.params.id, ownerId: req.userId });
    if (!group) throw new ApiError(404, 'Group not found');

    const next = new Set([...group.deviceIds, ...buttonIds]);
    group.deviceIds = Array.from(next);
    await group.save();
    res.json(group);
}));

router.delete('/groups/:id/devices/:buttonId', asyncHandler(async (req, res) => {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.userId });
    if (!group) throw new ApiError(404, 'Group not found');

    group.deviceIds = group.deviceIds.filter((id) => id !== req.params.buttonId);
    await group.save();
    res.json(group);
}));

router.post('/groups/:id/on', asyncHandler(async (req, res) => {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.userId });
    if (!group) throw new ApiError(404, 'Group not found');
    if (group.deviceIds.length === 0) return res.json({ message: 'Group is empty', applied: 0 });

    const result = await Device.updateMany(
        { ownerId: req.userId, buttonId: { $in: group.deviceIds } },
        { $set: { state: 1, lastSeen: new Date() } }
    );

    for (const buttonId of group.deviceIds) {
        broadcastTo(req.userId, {
            type: 'group.toggle',
            data: { buttonId, state: 1, groupId: group._id, groupName: group.name }
        });
    }

    res.json({ message: 'Group turned on', applied: result.modifiedCount || 0 });
}));

router.post('/groups/:id/off', asyncHandler(async (req, res) => {
    const group = await Group.findOne({ _id: req.params.id, ownerId: req.userId });
    if (!group) throw new ApiError(404, 'Group not found');
    if (group.deviceIds.length === 0) return res.json({ message: 'Group is empty', applied: 0 });

    const result = await Device.updateMany(
        { ownerId: req.userId, buttonId: { $in: group.deviceIds } },
        { $set: { state: 0, lastSeen: new Date() } }
    );

    for (const buttonId of group.deviceIds) {
        broadcastTo(req.userId, {
            type: 'group.toggle',
            data: { buttonId, state: 0, groupId: group._id, groupName: group.name }
        });
    }

    res.json({ message: 'Group turned off', applied: result.modifiedCount || 0 });
}));

module.exports = router;
