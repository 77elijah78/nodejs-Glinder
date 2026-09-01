const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
    next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
    const statusCode = err.statusCode || 500;
    const message = err.isOperational ? err.message : 'Internal server error';

    if (statusCode >= 500) {
        console.error('Unhandled error:', err);
    }

    res.status(statusCode).json({ error: message });
}

module.exports = { notFound, errorHandler };
