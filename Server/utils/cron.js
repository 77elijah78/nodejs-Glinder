const cronRegex = /^(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)$/;

const fieldToValues = (field, min, max) => {
    if (field === '*') {
        const out = [];
        for (let i = min; i <= max; i += 1) out.push(i);
        return out;
    }
    const stepMatch = field.match(/^\*\/(\d+)$/);
    if (stepMatch) {
        const step = parseInt(stepMatch[1], 10);
        if (!step) throw new Error('Invalid step');
        const out = [];
        for (let i = min; i <= max; i += step) out.push(i);
        return out;
    }
    if (field.includes(',')) {
        return field.split(',').map((p) => parseRange(p, min, max)).flat();
    }
    return [parseRange(field, min, max)];
};

const parseRange = (part, min, max) => {
    const [a, b] = part.split('-');
    if (b === undefined) {
        const n = parseInt(a, 10);
        if (Number.isNaN(n) || n < min || n > max) throw new Error(`Out of range: ${part}`);
        return n;
    }
    const lo = parseInt(a, 10);
    const hi = parseInt(b, 10);
    if (Number.isNaN(lo) || Number.isNaN(hi) || lo < min || hi > max || lo > hi) {
        throw new Error(`Invalid range: ${part}`);
    }
    const out = [];
    for (let i = lo; i <= hi; i += 1) out.push(i);
    return out;
};

const parseCron = (expr) => {
    const match = cronRegex.exec(expr);
    if (!match) throw new Error('Cron must have 5 fields');
    const minute = fieldToValues(match[1], 0, 59);
    const hour = fieldToValues(match[2], 0, 23);
    const day = fieldToValues(match[3], 1, 31);
    const month = fieldToValues(match[4], 1, 12);
    const dow = fieldToValues(match[5], 0, 6);
    return { minute, hour, day, month, dow };
};

const nextRun = (expr, from = new Date()) => {
    const c = parseCron(expr);
    const start = new Date(from.getTime() + 60 * 1000);
    start.setSeconds(0, 0);
    const limit = new Date(start.getTime() + 366 * 24 * 60 * 60 * 1000);
    const cursor = new Date(start);
    while (cursor < limit) {
        if (
            c.minute.includes(cursor.getMinutes()) &&
            c.hour.includes(cursor.getHours()) &&
            c.month.includes(cursor.getMonth() + 1) &&
            c.day.includes(cursor.getDate()) &&
            c.dow.includes(cursor.getDay())
        ) {
            return new Date(cursor);
        }
        cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return null;
};

const matches = (expr, at = new Date()) => {
    const c = parseCron(expr);
    return (
        c.minute.includes(at.getMinutes()) &&
        c.hour.includes(at.getHours()) &&
        c.month.includes(at.getMonth() + 1) &&
        c.day.includes(at.getDate()) &&
        c.dow.includes(at.getDay())
    );
};

module.exports = { parseCron, nextRun, matches };
