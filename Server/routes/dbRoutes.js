const express = require('express');
const User = require('../models/userModel');

const router = express.Router();

router.post('/syncDB', async (req, res) => {
    try {
        const { clientId } = req.body;
        if (!clientId) return res.status(400).json({ error: "clientId is required" });

        const user = await User.findOne(
            { clientId },
            { stats: 1, _id: 0 }
        );

        if (!user) return res.status(404).json({ error: "User not found" });

        res.json(user.stats || []);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
