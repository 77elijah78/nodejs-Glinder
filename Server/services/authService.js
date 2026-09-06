const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const { SECRET_KEY } = require('../config/keys');
const ApiError = require('../utils/ApiError');
const ActivityLog = require('../models/activityLogModel');
const Notification = require('../models/notificationModel');

async function logLogin(clientId, req) {
    try {
        const ip = req.ip;
        const ua = req.headers['user-agent'] || null;
        await ActivityLog.create({
            ownerId: clientId,
            type: 'auth.login',
            target: null,
            metadata: { ip, userAgent: ua, timestamp: new Date().toISOString() }
        });

        const recent = await ActivityLog.find({
            ownerId: clientId,
            type: 'auth.login'
        }).sort({ createdAt: -1 }).limit(5).lean();

        const seenIps = new Set(recent.filter((r) => r.metadata && r.metadata.ip).map((r) => r.metadata.ip));
        const seenUAs = new Set(recent.filter((r) => r.metadata && r.metadata.userAgent).map((r) => r.metadata.userAgent));

        const isNewIp = ip && !seenIps.has(ip);
        const isNewUa = ua && !seenUAs.has(ua);

        if (isNewIp || isNewUa) {
            const parts = [];
            if (isNewIp) parts.push(`IP: ${ip}`);
            if (isNewUa) parts.push(`Device: ${ua}`);

            await Notification.create({
                ownerId: clientId,
                title: 'New login detected',
                body: `Login from ${parts.join(', ')}`,
                level: 'warning',
                metadata: { ip, userAgent: ua, isNewIp, isNewUa }
            }).catch(() => {});
        }
    } catch (err) {
        console.error('logLogin failed:', err.message);
    }
}

async function registerUser(firstName, lastName, phoneNumber, password) {
  const newUser = new User({ firstName, lastName, phoneNumber, password });
  await newUser.save();
  return newUser;
}

async function loginUser(phoneNumber, password, req) {
  const user = await User.findOne({ phoneNumber }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, 'auth failed!');
  }

  const token = jwt.sign({ clientId: user.clientId }, SECRET_KEY, { expiresIn: '1h' });
  await logLogin(user.clientId, req || {});
  return { user, token };
}

async function refreshToken(oldToken) {
  if (!oldToken) throw new ApiError(401, 'No token provided');
  let decoded;
  try {
    decoded = jwt.verify(oldToken, SECRET_KEY);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired token');
  }
  const user = await User.findOne({ clientId: decoded.clientId });
  if (!user) throw new ApiError(404, 'User not found');

  const token = jwt.sign({ clientId: user.clientId }, SECRET_KEY, { expiresIn: '1h' });
  return { token, user };
}

module.exports = { registerUser, loginUser, refreshToken };
