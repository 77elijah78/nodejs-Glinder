const CODE_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const store = new Map();

const set = (phoneNumber) => {
    const existing = store.get(phoneNumber);
    if (existing && Date.now() - existing.lastSentAt < RESEND_COOLDOWN_MS) {
        const err = new Error('Please wait before requesting a new code');
        err.statusCode = 429;
        throw err;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    store.set(phoneNumber, {
        code,
        attempts: 0,
        createdAt: Date.now(),
        lastSentAt: Date.now()
    });
    return code;
};

const consume = (phoneNumber, code) => {
    const entry = store.get(phoneNumber);
    if (!entry) return { ok: false, reason: 'no_pending' };
    if (Date.now() - entry.createdAt > CODE_TTL_MS) {
        store.delete(phoneNumber);
        return { ok: false, reason: 'expired' };
    }
    entry.attempts += 1;
    if (entry.attempts > MAX_ATTEMPTS) {
        store.delete(phoneNumber);
        return { ok: false, reason: 'too_many_attempts' };
    }
    if (entry.code !== code) return { ok: false, reason: 'incorrect' };
    store.delete(phoneNumber);
    return { ok: true };
};

const remove = (phoneNumber) => store.delete(phoneNumber);

module.exports = { set, consume, remove };
