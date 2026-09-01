const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    level: { type: String, enum: ['info', 'success', 'warning', 'error'], default: 'info' },
    read: { type: Boolean, default: false },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

NotificationSchema.index({ ownerId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
