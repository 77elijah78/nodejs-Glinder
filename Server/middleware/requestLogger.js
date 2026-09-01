function requestLogger(req, res, next) {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
        const entry = {
            level: 'info',
            type: 'http',
            method: req.method,
            url: req.originalUrl,
            status: res.statusCode,
            durationMs: Number(durationMs.toFixed(2)),
            ip: req.ip,
            userAgent: req.headers['user-agent'] || null,
            timestamp: new Date().toISOString()
        };
        if (res.statusCode >= 500) entry.level = 'error';
        else if (res.statusCode >= 400) entry.level = 'warn';
        console.log(JSON.stringify(entry));
    });
    next();
}

module.exports = requestLogger;
