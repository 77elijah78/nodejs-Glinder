const Schedule = require('../models/scheduleModel');
const Device = require('../models/deviceModel');
const ActivityLog = require('../models/activityLogModel');
const { matches, nextRun } = require('../utils/cron');

let timer = null;

const tick = async () => {
    const now = new Date();
    const due = await Schedule.find({
        enabled: true,
        $or: [
            { nextRunAt: { $lte: now } },
            { nextRunAt: null }
        ]
    });

    for (const schedule of due) {
        try {
            if (!matches(schedule.cron, now)) {
                schedule.nextRunAt = nextRun(schedule.cron, now);
                await schedule.save();
                continue;
            }

            const device = await Device.findOne({
                ownerId: schedule.ownerId,
                buttonId: schedule.buttonId
            });
            if (device) {
                device.state = schedule.action;
                device.lastSeen = new Date();
                await device.save();

                await ActivityLog.create({
                    ownerId: schedule.ownerId,
                    type: 'schedule.run',
                    target: schedule.buttonId,
                    metadata: { scheduleId: schedule._id, action: schedule.action }
                }).catch(() => {});
            }

            schedule.lastRunAt = new Date();
            schedule.nextRunAt = nextRun(schedule.cron, now);
            await schedule.save();
        } catch (err) {
            console.error(`schedule ${schedule._id} failed:`, err.message);
        }
    }
};

const start = () => {
    if (timer) return;
    timer = setInterval(tick, 60 * 1000);
    tick();
    console.log('Schedule runner started');
};

const stop = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
};

module.exports = { start, stop };
