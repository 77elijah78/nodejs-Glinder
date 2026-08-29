const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');


const UserSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  phoneNumber: { type: String, unique: true },
  password: String,
  clientId: { type: String, unique: true, default: uuidv4 },
  stats: {type: [{"buttonId":String,"state":Number}], default:[]}
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

const User = mongoose.model('User', UserSchema);
module.exports = User;
