const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const verifyToken = require('../middleware/authMiddleware');
const { onlineCount } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.get('/online', asyncHandler(async (req, res) => {
    res.json({
        totalSockets: onlineCount(),
        you: req.userId
    });
}));

module.exports = router;
