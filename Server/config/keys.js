const SECRET_KEY = process.env.SECRET_KEY || 'your_super_secret_key';
const DB_URL = process.env.DB_URL || 'mongodb://localhost:27017/websocketDB';
const SMS_API_KEY = process.env.SMS_API_KEY || 'dYhw06ibuNrelKbf5GvlFxUXnZHqgpvEsjoTe7EZrRyW58CO';

module.exports = { SECRET_KEY, DB_URL, SMS_API_KEY };
