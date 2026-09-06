const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Notification = require('../models/notificationModel');
const verifyToken = require('../middleware/authMiddleware');
const { broadcastTo } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.get('/notifications', asyncHandler(async (req, res) => {
    const unreadOnly = req.query.unread === 'true';
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const query = { ownerId: req.userId };
    if (unreadOnly) query.read = false;

    const items = await Notification.find(query).sort({ createdAt: -1 }).limit(limit);
    const unreadCount = await Notification.countDocuments({ ownerId: req.userId, read: false });
    res.json({ unreadCount, items });
}));

router.post('/notifications', asyncHandler(async (req, res) => {
    const { title, body, level, metadata } = req.body;
    if (!title) throw new ApiError(400, 'title is required');

    const note = await Notification.create({
        ownerId: req.userId,
        title,
        body: body || '',
        level: level || 'info',
        metadata: metadata || {}
    });

    broadcastTo(req.userId, {
        type: 'notification.created',
        data: note
    });

    res.status(201).json(note);
}));

router.patch('/notifications/:id/read', asyncHandler(async (req, res) => {
    const note = await Notification.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.userId },
        { read: true },
        { new: true }
    );
    if (!note) throw new ApiError(404, 'Notification not found');
    res.json(note);
}));

router.post('/notifications/read-all', asyncHandler(async (req, res) => {
    const result = await Notification.updateMany(
        { ownerId: req.userId, read: false },
        { $set: { read: true } }
    );
    res.json({ modified: result.modifiedCount || 0 });
}));

router.delete('/notifications/:id', asyncHandler(async (req, res) => {
    const note = await Notification.findOneAndDelete({ _id: req.params.id, ownerId: req.userId });
    if (!note) throw new ApiError(404, 'Notification not found');
    res.json({ message: 'Notification deleted', id: note._id });
}));

module.exports = router;
