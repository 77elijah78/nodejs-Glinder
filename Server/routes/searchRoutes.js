const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const User = require('../models/userModel');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

router.get('/search', asyncHandler(async (req, res) => {
    const { phoneNumber, clientId } = req.query;
    if (!phoneNumber && !clientId) {
        throw new ApiError(400, 'phoneNumber or clientId query param is required');
    }

    const query = phoneNumber ? { phoneNumber } : { clientId };
    const user = await User.findOne(query, { password: 0, __v: 0 });
    if (!user) throw new ApiError(404, 'User not found');

    res.json(user);
}));

module.exports = router;
