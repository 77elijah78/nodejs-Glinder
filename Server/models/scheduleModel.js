const mongoose = require('mongoose');

const ScheduleSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    buttonId: { type: String, required: true, index: true },
    action: { type: Number, required: true, min: 0, max: 1 },
    cron: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    lastRunAt: { type: Date, default: null },
    nextRunAt: { type: Date, default: null }
}, { timestamps: true });

ScheduleSchema.index({ ownerId: 1, buttonId: 1 });
ScheduleSchema.index({ enabled: 1, nextRunAt: 1 });

module.exports = mongoose.model('Schedule', ScheduleSchema);
