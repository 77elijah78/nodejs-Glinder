const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

const hashPassword = async (plain) => {
    if (typeof plain !== 'string' || plain.length < 6) {
        throw new Error('Password must be a string of at least 6 characters');
    }
    return bcrypt.hash(plain, SALT_ROUNDS);
};

const comparePassword = async (plain, hash) => bcrypt.compare(plain, hash);

module.exports = { hashPassword, comparePassword, SALT_ROUNDS };
