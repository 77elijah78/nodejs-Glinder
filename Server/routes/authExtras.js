const express = require('express');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/logout', (req, res) => {
    if (req.session) {
        req.session.destroy(() => {});
    }
    res.setHeader('x-auth-token', '');
    res.setHeader('Access-Control-Expose-Headers', 'x-auth-token');
    res.json({ message: 'Logged out' });
});

router.get('/verify', verifyToken, (req, res) => {
    res.json({ valid: true, clientId: req.userId });
});

module.exports = router;
