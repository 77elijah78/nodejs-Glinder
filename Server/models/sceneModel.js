const mongoose = require('mongoose');

const SceneActionSchema = new mongoose.Schema({
    buttonId: { type: String, required: true },
    state: { type: Number, required: true }
}, { _id: false });

const SceneSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    icon: { type: String, default: 'sparkles' },
    actions: { type: [SceneActionSchema], default: [] },
    lastRunAt: { type: Date, default: null }
}, { timestamps: true });

SceneSchema.index({ ownerId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Scene', SceneSchema);
