try { require('dotenv').config(); } catch (_) { /* dotenv optional */ }

const SECRET_KEY = process.env.SECRET_KEY || 'your_super_secret_key';
const DB_URL = process.env.DB_URL || 'mongodb://localhost:27017/websocketDB';
const SMS_API_KEY = process.env.SMS_API_KEY || 'dYhw06ibuNrelKbf5GvlFxUXnZHqgpvEsjoTe7EZrRyW58CO';
const PORT = parseInt(process.env.PORT || '3000', 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

module.exports = { SECRET_KEY, DB_URL, SMS_API_KEY, PORT, CORS_ORIGIN, JWT_EXPIRES_IN };
