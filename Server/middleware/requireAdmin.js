const ApiError = require('../utils/ApiError');
const User = require('../models/userModel');

const requireAdmin = async (req, res, next) => {
    try {
        const user = await User.findOne({ clientId: req.userId }).select('role');
        if (!user) throw new ApiError(404, 'User not found');
        if (user.role !== 'admin') throw new ApiError(403, 'Admin privileges required');
        next();
    } catch (err) {
        next(err);
    }
};

module.exports = requireAdmin;
