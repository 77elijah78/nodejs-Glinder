const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Scene = require('../models/sceneModel');
const Device = require('../models/deviceModel');
const verifyToken = require('../middleware/authMiddleware');
const { broadcastTo } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.get('/scenes', asyncHandler(async (req, res) => {
    const scenes = await Scene.find({ ownerId: req.userId }).sort({ name: 1 });
    res.json(scenes);
}));

router.post('/scenes', asyncHandler(async (req, res) => {
    const { name, icon, actions } = req.body;
    if (!name) throw new ApiError(400, 'name is required');
    if (!Array.isArray(actions)) throw new ApiError(400, 'actions must be an array');

    try {
        const scene = await Scene.create({
            ownerId: req.userId,
            name,
            icon: icon || 'sparkles',
            actions: actions.map((a) => ({
                buttonId: a.buttonId,
                state: a.state
            }))
        });
        res.status(201).json(scene);
    } catch (err) {
        if (err.code === 11000) throw new ApiError(409, 'A scene with this name already exists');
        throw err;
    }
}));

router.patch('/scenes/:id', asyncHandler(async (req, res) => {
    const updates = {};
    ['name', 'icon', 'actions'].forEach((k) => {
        if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const scene = await Scene.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.userId },
        updates,
        { new: true }
    );
    if (!scene) throw new ApiError(404, 'Scene not found');
    res.json(scene);
}));

router.delete('/scenes/:id', asyncHandler(async (req, res) => {
    const scene = await Scene.findOneAndDelete({ _id: req.params.id, ownerId: req.userId });
    if (!scene) throw new ApiError(404, 'Scene not found');
    res.json({ message: 'Scene removed', id: scene._id });
}));

router.post('/scenes/:id/run', asyncHandler(async (req, res) => {
    const scene = await Scene.findOne({ _id: req.params.id, ownerId: req.userId });
    if (!scene) throw new ApiError(404, 'Scene not found');

    const ops = scene.actions.map((a) => ({
        updateOne: {
            filter: { ownerId: req.userId, buttonId: a.buttonId },
            update: { $set: { state: a.state, lastSeen: new Date() } }
        }
    }));
    if (ops.length) await Device.bulkWrite(ops);
    scene.lastRunAt = new Date();
    await scene.save();

    for (const action of scene.actions) {
        broadcastTo(req.userId, {
            type: 'scene.run',
            data: { buttonId: action.buttonId, state: action.state, sceneId: scene._id }
        });
    }

    res.json({ message: 'Scene executed', applied: ops.length, lastRunAt: scene.lastRunAt });
}));

module.exports = router;
