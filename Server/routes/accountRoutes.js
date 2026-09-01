const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const verifyToken = require('../middleware/authMiddleware');
const User = require('../models/userModel');
const { comparePassword, hashPassword } = require('../services/passwordService');

const router = express.Router();
router.use(verifyToken);

router.post('/change-password', asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        throw new ApiError(400, 'currentPassword and newPassword are required');
    }
    if (newPassword.length < 6) {
        throw new ApiError(400, 'newPassword must be at least 6 characters');
    }

    const user = await User.findOne({ clientId: req.userId }).select('+password');
    if (!user) throw new ApiError(404, 'User not found');

    const ok = await comparePassword(currentPassword, user.password);
    if (!ok) throw new ApiError(401, 'Current password is incorrect');

    user.password = newPassword; // pre-save hook will hash
    await user.save();

    res.json({ message: 'Password updated' });
}));

router.patch('/update-profile', asyncHandler(async (req, res) => {
    const updates = {};
    if (typeof req.body.firstName === 'string') updates.firstName = req.body.firstName.trim();
    if (typeof req.body.lastName === 'string') updates.lastName = req.body.lastName.trim();

    const user = await User.findOneAndUpdate(
        { clientId: req.userId },
        updates,
        { new: true }
    );
    if (!user) throw new ApiError(404, 'User not found');

    res.json({
        clientId: user.clientId,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber
    });
}));

module.exports = router;
