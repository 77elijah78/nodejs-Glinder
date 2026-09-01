const ApiError = require('./ApiError');

const requireFields = (body, fields) => {
    const missing = fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
    if (missing.length) {
        throw new ApiError(400, `Missing required fields: ${missing.join(', ')}`);
    }
};

const isString = (value, min = 1, max = 256) => {
    if (typeof value !== 'string') return false;
    if (value.length < min || value.length > max) return false;
    return true;
};

const isPhoneNumber = (value) => isString(value, 5, 20) && /^[0-9+\-\s()]+$/.test(value);

module.exports = { requireFields, isString, isPhoneNumber };
