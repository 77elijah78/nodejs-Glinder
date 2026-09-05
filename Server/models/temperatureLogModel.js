const mongoose = require('mongoose');

const TemperatureLogSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    buttonId: { type: String, required: true, index: true },
    temperature: { type: Number, required: true },
    humidity: { type: Number, default: null },
    unit: { type: String, default: 'C' }
}, { timestamps: true });

TemperatureLogSchema.index({ ownerId: 1, buttonId: 1, createdAt: -1 });

module.exports = mongoose.model('TemperatureLog', TemperatureLogSchema);
