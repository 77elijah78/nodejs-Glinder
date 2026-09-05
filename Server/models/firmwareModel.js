const mongoose = require('mongoose');

const FirmwareSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    buttonId: { type: String, required: true, index: true },
    currentVersion: { type: String, default: '' },
    latestVersion: { type: String, default: '' },
    status: { type: String, enum: ['idle', 'updating', 'failed', 'completed'], default: 'idle' },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    log: { type: String, default: '' }
}, { timestamps: true });

FirmwareSchema.index({ ownerId: 1, buttonId: 1 }, { unique: true });

module.exports = mongoose.model('Firmware', FirmwareSchema);
