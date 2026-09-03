const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const verifyToken = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/requireAdmin');
const User = require('../models/userModel');
const Device = require('../models/deviceModel');
const Group = require('../models/groupModel');
const Scene = require('../models/sceneModel');
const { onlineCount } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken, requireAdmin);

router.get('/users', asyncHandler(async (req, res) => {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
    const skip = parseInt(req.query.skip || '0', 10);
    const q = req.query.q;

    const filter = q
        ? { $or: [
            { firstName: new RegExp(q, 'i') },
            { lastName: new RegExp(q, 'i') },
            { phoneNumber: new RegExp(q) }
        ] }
        : {};

    const [items, total] = await Promise.all([
        User.find(filter, { password: 0, __v: 0 })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        User.countDocuments(filter)
    ]);

    res.json({ total, limit, skip, items });
}));

router.patch('/users/:clientId/role', asyncHandler(async (req, res) => {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
        throw new ApiError(400, "role must be 'user' or 'admin'");
    }
    const user = await User.findOneAndUpdate(
        { clientId: req.params.clientId },
        { $set: { role } },
        { new: true, projection: { password: 0, __v: 0 } }
    );
    if (!user) throw new ApiError(404, 'User not found');
    res.json(user);
}));

router.get('/stats', asyncHandler(async (req, res) => {
    const [users, devices, groups, scenes] = await Promise.all([
        User.countDocuments(),
        Device.countDocuments(),
        Group.countDocuments(),
        Scene.countDocuments()
    ]);
    res.json({ users, devices, groups, scenes, onlineSockets: onlineCount() });
}));

module.exports = router;
