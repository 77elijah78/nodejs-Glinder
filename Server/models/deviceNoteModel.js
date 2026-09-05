const mongoose = require('mongoose');

const DeviceNoteSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    buttonId: { type: String, required: true, index: true },
    text: { type: String, required: true, trim: true },
    color: { type: String, default: '#fff7ed' }
}, { timestamps: true });

DeviceNoteSchema.index({ ownerId: 1, buttonId: 1, createdAt: -1 });

module.exports = mongoose.model('DeviceNote', DeviceNoteSchema);
