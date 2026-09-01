const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const verifyToken = require('../middleware/authMiddleware');
const User = require('../models/userModel');

const router = express.Router();

router.get('/me', verifyToken, asyncHandler(async (req, res) => {
    const user = await User.findOne({ clientId: req.userId });
    if (!user) throw new ApiError(404, 'User not found');

    res.json({
        clientId: user.clientId,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        createdAt: user.createdAt
    });
}));

module.exports = router;
