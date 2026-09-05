const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Location = require('../models/locationModel');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();
router.use(verifyToken);

router.get('/devices/:buttonId/location', asyncHandler(async (req, res) => {
    const loc = await Location.findOne({ ownerId: req.userId, buttonId: req.params.buttonId });
    if (!loc) return res.json({ lat: null, lng: null, address: '', updatedAt: null });
    res.json(loc);
}));

router.post('/devices/:buttonId/location', asyncHandler(async (req, res) => {
    const { lat, lng, address } = req.body;
    if (typeof lat !== 'number' || typeof lng !== 'number') {
        throw new ApiError(400, 'lat and lng must be numbers');
    }

    const loc = await Location.findOneAndUpdate(
        { ownerId: req.userId, buttonId: req.params.buttonId },
        { lat, lng, address: address || '', updatedAt: new Date() },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(loc);
}));

module.exports = router;
