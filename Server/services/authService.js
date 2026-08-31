const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const { SECRET_KEY } = require('../config/keys');

async function registerUser(firstName, lastName, phoneNumber, password) {
  const newUser = new User({ firstName, lastName, phoneNumber, password });
  await newUser.save();
  return newUser;
}

async function loginUser(phoneNumber, password) {
  const user = await User.findOne({ phoneNumber }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new Error('auth failed!');
  }

  const token = jwt.sign({ clientId: user.clientId }, SECRET_KEY, { expiresIn: '1h' });
  return { user, token };
}

module.exports = { registerUser, loginUser };
