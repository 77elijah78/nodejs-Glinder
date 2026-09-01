const mongoose = require('mongoose');

const GroupSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    icon: { type: String, default: 'home' },
    deviceIds: { type: [String], default: [] },
    order: { type: Number, default: 0 }
}, { timestamps: true });

GroupSchema.index({ ownerId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Group', GroupSchema);
