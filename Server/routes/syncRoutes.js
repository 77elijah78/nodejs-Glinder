const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const verifyToken = require('../middleware/authMiddleware');
const User = require('../models/userModel');
const Device = require('../models/deviceModel');
const Group = require('../models/groupModel');
const Scene = require('../models/sceneModel');
const Schedule = require('../models/scheduleModel');
const Notification = require('../models/notificationModel');

const router = express.Router();
router.use(verifyToken);

router.get('/sync-all', asyncHandler(async (req, res) => {
    const [user, devices, groups, scenes, schedules, notifications, unreadCount] = await Promise.all([
        User.findOne({ clientId: req.userId }, { password: 0, __v: 0 }),
        Device.find({ ownerId: req.userId }).sort({ createdAt: -1 }),
        Group.find({ ownerId: req.userId }).sort({ order: 1, name: 1 }),
        Scene.find({ ownerId: req.userId }).sort({ name: 1 }),
        Schedule.find({ ownerId: req.userId }).sort({ createdAt: -1 }),
        Notification.find({ ownerId: req.userId }).sort({ createdAt: -1 }).limit(20),
        Notification.countDocuments({ ownerId: req.userId, read: false })
    ]);

    res.json({
        syncedAt: new Date().toISOString(),
        user,
        devices,
        groups,
        scenes,
        schedules,
        notifications: { unreadCount, items: notifications }
    });
}));

module.exports = router;
