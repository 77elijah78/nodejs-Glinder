const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Group = require('../models/groupModel');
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

module.exports = router;
