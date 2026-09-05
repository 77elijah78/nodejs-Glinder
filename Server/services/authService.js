const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const { SECRET_KEY } = require('../config/keys');
const ApiError = require('../utils/ApiError');
const ActivityLog = require('../models/activityLogModel');

async function logLogin(clientId, req) {
    try {
        await ActivityLog.create({
            ownerId: clientId,
            type: 'auth.login',
            target: null,
            metadata: {
                ip: req.ip,
                userAgent: req.headers['user-agent'] || null,
                timestamp: new Date().toISOString()
            }
        });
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
