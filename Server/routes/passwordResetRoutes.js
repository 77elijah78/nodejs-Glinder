const express = require('express');
const { verifyUser } = require('../services/phoneVerification');
const passwordResetStore = require('../services/passwordResetStore');
const User = require('../models/userModel');
const { hashPassword } = require('../services/passwordService');
const { verificationLimiter } = require('../middleware/rateLimiter');
const ApiError = require('../utils/ApiError');

const router = express.Router();

router.post('/forgot-password', verificationLimiter, async (req, res) => {
    try {
        const { phoneNumber } = req.body;
        if (!phoneNumber) return res.status(400).json({ error: 'phoneNumber is required' });

        const user = await User.findOne({ phoneNumber });
        if (!user) throw new ApiError(404, 'No user with that phone number');

        const code = passwordResetStore.set(phoneNumber);
        await verifyUser(user.firstName, user.lastName, phoneNumber, '__reset__');
        res.json({ verification: 'sent', code });
    } catch (err) {
        res.status(err.statusCode || 400).json({ error: err.message });
    }
});

router.post('/reset-password', async (req, res) => {
    try {
        const { phoneNumber, code, newPassword } = req.body;
        if (!phoneNumber || !code || !newPassword) {
            return res.status(400).json({ error: 'phoneNumber, code, newPassword are required' });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ error: 'newPassword must be at least 6 characters' });
        }

        const result = passwordResetStore.consume(phoneNumber, code);
        if (!result.ok) {
            const messages = {
                no_pending: 'No password reset pending for this number',
                expired: 'Reset code expired, please request a new one',
                too_many_attempts: 'Too many attempts, please request a new code',
                incorrect: 'Reset code is incorrect'
            };
            throw new ApiError(400, messages[result.reason] || 'Invalid code');
        }

        const user = await User.findOne({ phoneNumber });
        if (!user) throw new ApiError(404, 'User not found');

        user.password = newPassword;
        await user.save();

        res.json({ message: 'Password reset successful' });
    } catch (err) {
        res.status(err.statusCode || 400).json({ error: err.message });
    }
});

module.exports = router;
