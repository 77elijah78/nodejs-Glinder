const CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute between resends
const MAX_ATTEMPTS = 5;

const store = new Map();

const set = (phoneNumber, payload) => {
    const existing = store.get(phoneNumber);
    if (existing && Date.now() - existing.lastSentAt < RESEND_COOLDOWN_MS) {
        const err = new Error('Please wait before requesting a new code');
        err.statusCode = 429;
        throw err;
    }
    store.set(phoneNumber, {
        ...payload,
        attempts: 0,
        createdAt: Date.now(),
        lastSentAt: Date.now()
    });
};

const get = (phoneNumber) => store.get(phoneNumber);

const consume = (phoneNumber) => {
    const entry = store.get(phoneNumber);
    if (!entry) return null;
    if (Date.now() - entry.createdAt > CODE_TTL_MS) {
        store.delete(phoneNumber);
        return null;
    }
    entry.attempts += 1;
    if (entry.attempts > MAX_ATTEMPTS) {
        store.delete(phoneNumber);
        return null;
    }
    return entry;
};

const remove = (phoneNumber) => store.delete(phoneNumber);

const ttlMs = () => CODE_TTL_MS;

module.exports = { set, get, consume, remove, ttlMs };
