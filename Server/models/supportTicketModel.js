const mongoose = require('mongoose');

const SupportTicketSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    messages: { type: [{ role: String, text: String, createdAt: Date }], default: [] }
}, { timestamps: true });

SupportTicketSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('SupportTicket', SupportTicketSchema);
