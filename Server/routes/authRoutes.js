const express = require('express');
const { registerUser, loginUser, refreshToken } = require('../services/authService');
const { verifyUser } = require('../services/phoneVerification');
const User = require('../models/userModel');
const { getDevices } = require('../services/countDevices');
const verificationStore = require('../services/verificationStore');
const { authLimiter, verificationLimiter } = require('../middleware/rateLimiter');

const router1 = express.Router();

router1.post('/signup', authLimiter, async (req, res) => {
    try {
      const { firstName, lastName, phoneNumber, password } = req.body;
        const existingUser = await User.findOne({phoneNumber});
        if(existingUser){
          throw new Error('User already exists')
        }
        const code = await verifyUser(firstName, lastName, phoneNumber, password);

        verificationStore.set(phoneNumber, { firstName, lastName, password, code });
        res.json({ verification: "set", expiresIn: verificationStore.ttlMs() / 1000 });
        console.log("Verification code sent");
        console.log(code)
    } catch (error) {
        res.status(error.statusCode || 400).json({ error: error.message });
        console.log(`phoneNumber: ${req.body.phoneNumber} is failed to Register`  );
    }
});

router1.post('/login', authLimiter, async (req, res) => {
  try {
    const userAgent = req.headers['user-agent'];
    console.log(userAgent)
    const { user, token } = await loginUser(req.body.phoneNumber, req.body.password);

    res.setHeader('x-auth-token', token);
    res.setHeader('Access-Control-Expose-Headers', 'x-auth-token');

    res.status(200).json({ token , user }); 
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router1.post('/verification', verificationLimiter, async (req, res) => {
  try {
    const { phoneNumber, code } = req.body;
    const stored = verificationStore.consume(phoneNumber);
    if (!stored) {
      return res.status(400).json({ error: 'No verification pending for this number' });
    }

    const storeCode = stored.code;
    const { firstName, lastName, password } = stored;

    if (storeCode == code) {
      const user = await registerUser(firstName, lastName, phoneNumber, password);
      verificationStore.remove(phoneNumber);
      return res.json({ message: "موفق" });
    }
    throw new Error("Verification code is incorect");
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router1.post('/resend', verificationLimiter, async (req, res) => {
  try {
    const { phoneNumber, firstName, lastName, password } = req.body;
    if (!phoneNumber || !firstName || !lastName || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const existing = await User.findOne({ phoneNumber });
    if (existing) return res.status(400).json({ error: 'User already exists' });

    const code = await verifyUser(firstName, lastName, phoneNumber, password);
    verificationStore.set(phoneNumber, { firstName, lastName, password, code });
    res.json({ verification: "resent", expiresIn: verificationStore.ttlMs() / 1000 });
  } catch (error) {
    res.status(error.statusCode || 400).json({ error: error.message });
  }
});

router1.post('/getcondevices', async (req, res) => {
  try {
    const counts = await getDevices(req.body.clientId);
    res.json(counts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router1.post('/refresh', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1] || req.body.token;
    const { token: newToken, user } = await refreshToken(token);

    res.setHeader('x-auth-token', newToken);
    res.setHeader('Access-Control-Expose-Headers', 'x-auth-token');
    res.status(200).json({ token: newToken, user });
  } catch (error) {
    res.status(error.statusCode || 400).json({ error: error.message });
  }
});

module.exports = router1;
