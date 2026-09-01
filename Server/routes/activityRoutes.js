const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const verifyToken = require('../middleware/authMiddleware');
const ActivityLog = require('../models/activityLogModel');

const router = express.Router();
router.use(verifyToken);

router.get('/activity', asyncHandler(async (req, res) => {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const before = req.query.before ? new Date(req.query.before) : null;

    const query = { ownerId: req.userId };
    if (before && !isNaN(before.getTime())) query.createdAt = { $lt: before };

    const logs = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(limit);
    res.json({ count: logs.length, items: logs });
}));

router.post('/activity', asyncHandler(async (req, res) => {
    const { type, target, metadata } = req.body;
    if (!type) return res.status(400).json({ error: 'type is required' });

    const log = await ActivityLog.create({
        ownerId: req.userId,
        type,
        target: target || null,
        metadata: metadata || {}
    });
    res.status(201).json(log);
}));

const logActivity = async (ownerId, type, target, metadata) => {
    try {
        await ActivityLog.create({ ownerId, type, target, metadata: metadata || {} });
    } catch (err) {
        console.error('logActivity failed:', err.message);
    }
};

module.exports = router;
module.exports.logActivity = logActivity;
