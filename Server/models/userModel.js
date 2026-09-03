const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const StatSchema = new mongoose.Schema({
  buttonId: { type: String, required: true },
  state: { type: Number, default: 0 }
}, { _id: true });

const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  phoneNumber: { type: String, unique: true, required: true },
  password: { type: String, required: true, select: false },
  clientId: { type: String, unique: true, default: uuidv4 },
  role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
  stats: { type: [StatSchema], default: [] }
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

const User = mongoose.model('User', UserSchema);
module.exports = User;
