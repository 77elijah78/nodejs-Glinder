const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    target: { type: String, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

ActivityLogSchema.index({ ownerId: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
