const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const SupportTicket = require('../models/supportTicketModel');
const Notification = require('../models/notificationModel');
const verifyToken = require('../middleware/authMiddleware');
const { broadcastTo } = require('../services/wsBroadcast');

const router = express.Router();
router.use(verifyToken);

router.get('/tickets', asyncHandler(async (req, res) => {
    const tickets = await SupportTicket.find({ ownerId: req.userId }).sort({ createdAt: -1 });
    res.json(tickets);
}));

router.post('/tickets', asyncHandler(async (req, res) => {
    const { subject, description, priority } = req.body;
    if (!subject) throw new ApiError(400, 'subject is required');

    const ticket = await SupportTicket.create({
        ownerId: req.userId,
        subject,
        description: description || '',
        priority: priority || 'normal',
        messages: [{ role: 'user', text: description || subject, createdAt: new Date() }]
    });
    res.status(201).json(ticket);
}));

router.post('/tickets/:id/messages', asyncHandler(async (req, res) => {
    const { text, role } = req.body;
    if (!text) throw new ApiError(400, 'text is required');

    const ticket = await SupportTicket.findOne({ _id: req.params.id, ownerId: req.userId });
    if (!ticket) throw new ApiError(404, 'Ticket not found');

    ticket.messages.push({ role: role || 'user', text, createdAt: new Date() });
    if (ticket.status === 'open') ticket.status = 'in_progress';
    await ticket.save();
    res.json(ticket);
}));

router.patch('/tickets/:id', asyncHandler(async (req, res) => {
    const updates = {};
    ['status', 'priority'].forEach((k) => {
        if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    const ticket = await SupportTicket.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.userId },
        updates,
        { new: true }
    );
    if (!ticket) throw new ApiError(404, 'Ticket not found');

    if (updates.status && updates.status !== ticket.status) {
        await Notification.create({
            ownerId: req.userId,
            title: 'Support ticket updated',
            body: `Ticket "${ticket.subject}" is now ${updates.status}`,
            level: 'info',
            metadata: { ticketId: ticket._id, status: updates.status }
        }).catch(() => {});

        broadcastTo(req.userId, {
            type: 'ticket.updated',
            data: { ticketId: ticket._id, status: updates.status, subject: ticket.subject }
        });
    }

    res.json(ticket);
}));

module.exports = router;
