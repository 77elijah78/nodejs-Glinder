const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const verifyToken = require('../middleware/authMiddleware');
const User = require('../models/userModel');
const Device = require('../models/deviceModel');
const Group = require('../models/groupModel');
const Scene = require('../models/sceneModel');
const Schedule = require('../models/scheduleModel');
const DeviceShare = require('../models/deviceShareModel');

const router = express.Router();
router.use(verifyToken);

router.get('/backup', asyncHandler(async (req, res) => {
    const [user, devices, groups, scenes, schedules, sharedOut, sharedIn] = await Promise.all([
        User.findOne({ clientId: req.userId }, { password: 0, __v: 0 }),
        Device.find({ ownerId: req.userId }).lean(),
        Group.find({ ownerId: req.userId }).lean(),
        Scene.find({ ownerId: req.userId }).lean(),
        Schedule.find({ ownerId: req.userId }).lean(),
        DeviceShare.find({ ownerId: req.userId }).lean(),
        DeviceShare.find({ sharedWithId: req.userId }).lean()
    ]);

    res.json({
        exportedAt: new Date().toISOString(),
        version: 1,
        user,
        devices,
        groups,
        scenes,
        schedules,
        sharedOut,
        sharedIn
    });
}));

module.exports = router;
