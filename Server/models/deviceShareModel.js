const mongoose = require('mongoose');

const DeviceShareSchema = new mongoose.Schema({
    deviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true, index: true },
    ownerId: { type: String, required: true, index: true },
    sharedWithId: { type: String, required: true, index: true },
    permission: { type: String, enum: ['view', 'control'], default: 'view' }
}, { timestamps: true });

DeviceShareSchema.index({ deviceId: 1, sharedWithId: 1 }, { unique: true });
DeviceShareSchema.index({ sharedWithId: 1, createdAt: -1 });

module.exports = mongoose.model('DeviceShare', DeviceShareSchema);
