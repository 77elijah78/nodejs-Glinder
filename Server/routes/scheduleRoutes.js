const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const Schedule = require('../models/scheduleModel');
const Device = require('../models/deviceModel');
const verifyToken = require('../middleware/authMiddleware');
const { nextRun } = require('../utils/cron');

const router = express.Router();
router.use(verifyToken);

router.get('/schedules', asyncHandler(async (req, res) => {
    const schedules = await Schedule.find({ ownerId: req.userId }).sort({ createdAt: -1 });
    res.json(schedules);
}));

router.post('/schedules', asyncHandler(async (req, res) => {
    const { name, buttonId, action, cron, enabled } = req.body;
    if (!name || !buttonId || typeof action !== 'number' || !cron) {
        throw new ApiError(400, 'name, buttonId, action (0|1), cron are required');
    }
    if (![0, 1].includes(action)) throw new ApiError(400, 'action must be 0 or 1');

    const device = await Device.findOne({ ownerId: req.userId, buttonId });
    if (!device) throw new ApiError(404, 'Device not found');

    let computed;
    try {
        computed = nextRun(cron);
    } catch (err) {
        throw new ApiError(400, `Invalid cron: ${err.message}`);
    }
    if (!computed) throw new ApiError(400, 'Cron has no next run within a year');

    const schedule = await Schedule.create({
        ownerId: req.userId,
        name,
        buttonId,
        action,
        cron,
        enabled: enabled !== false,
        nextRunAt: computed
    });
    res.status(201).json(schedule);
}));

router.patch('/schedules/:id', asyncHandler(async (req, res) => {
    const updates = {};
    ['name', 'cron', 'enabled', 'action'].forEach((k) => {
        if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (updates.cron) {
        try {
            updates.nextRunAt = nextRun(updates.cron);
        } catch (err) {
            throw new ApiError(400, `Invalid cron: ${err.message}`);
        }
    }
    const schedule = await Schedule.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.userId },
        updates,
        { new: true }
    );
    if (!schedule) throw new ApiError(404, 'Schedule not found');
    res.json(schedule);
}));

router.delete('/schedules/:id', asyncHandler(async (req, res) => {
    const schedule = await Schedule.findOneAndDelete({ _id: req.params.id, ownerId: req.userId });
    if (!schedule) throw new ApiError(404, 'Schedule not found');
    res.json({ message: 'Schedule removed', id: schedule._id });
}));

module.exports = router;
