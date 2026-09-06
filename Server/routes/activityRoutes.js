const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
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

router.delete('/activity', asyncHandler(async (req, res) => {
    const olderThan = parseInt(req.query.olderThan || '30', 10);
    if (olderThan <= 0) throw new ApiError(400, 'olderThan must be a positive number');

    const cutoff = new Date(Date.now() - olderThan * 24 * 60 * 60 * 1000);
    const result = await ActivityLog.deleteMany({ ownerId: req.userId, createdAt: { $lt: cutoff } });

    res.json({ deleted: result.deletedCount || 0, cutoff });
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
