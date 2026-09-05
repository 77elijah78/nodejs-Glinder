const mongoose = require('mongoose');

const LocationSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    buttonId: { type: String, required: true, index: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

LocationSchema.index({ ownerId: 1, buttonId: 1 }, { unique: true });

module.exports = mongoose.model('Location', LocationSchema);
