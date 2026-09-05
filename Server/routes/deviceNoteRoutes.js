const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const DeviceNote = require('../models/deviceNoteModel');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();
router.use(verifyToken);

router.get('/devices/:buttonId/notes', asyncHandler(async (req, res) => {
    const notes = await DeviceNote.find({ ownerId: req.userId, buttonId: req.params.buttonId }).sort({ createdAt: -1 });
    res.json(notes);
}));

router.post('/devices/:buttonId/notes', asyncHandler(async (req, res) => {
    const { text, color } = req.body;
    if (!text) throw new ApiError(400, 'text is required');

    const note = await DeviceNote.create({
        ownerId: req.userId,
        buttonId: req.params.buttonId,
        text,
        color: color || '#fff7ed'
    });
    res.status(201).json(note);
}));

router.delete('/devices/:buttonId/notes/:id', asyncHandler(async (req, res) => {
    const note = await DeviceNote.findOneAndDelete({
        _id: req.params.id,
        ownerId: req.userId,
        buttonId: req.params.buttonId
    });
    if (!note) throw new ApiError(404, 'Note not found');
    res.json({ message: 'Note removed', id: note._id });
}));

module.exports = router;
