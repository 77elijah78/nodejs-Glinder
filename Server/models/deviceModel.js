const mongoose = require('mongoose');

const DeviceSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  buttonId: { type: String, required: true },
  name: { type: String, default: '' },
  type: { type: String, default: 'switch' },
  state: { type: Number, default: 0 },
  online: { type: Boolean, default: false },
  lastSeen: { type: Date, default: null }
}, { timestamps: true });

DeviceSchema.index({ ownerId: 1, buttonId: 1 }, { unique: true });

module.exports = mongoose.model('Device', DeviceSchema);
