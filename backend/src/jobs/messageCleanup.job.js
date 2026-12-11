const cron = require('node-cron');
const env = require('../config/env');
const databaseService = require('../services/database.service');
const { IST_TIMEZONE } = require('../utils/date');

let cleanupTask = null;

const runMessageCleanup = async () => {
  try {
    const result = await databaseService.cleanupExpiredMessages();
    console.info(
      `[MessageCleanupJob] Completed at ${result.executed_at}: deleted=${result.deleted_count}, remaining=${result.remaining_count}`
    );
    return result;
  } catch (error) {
    console.error(`[MessageCleanupJob] Failed: ${error.message}`);
    return null;
  }
};

const startMessageCleanupJob = () => {
  if (!env.appsScriptUrl || !env.appsScriptSecret) {
    console.warn('[MessageCleanupJob] Skipping cron startup: APPS_SCRIPT_URL/SECRET not configured.');
    return null;
  }

  if (!cron.validate(env.cleanupCronSchedule)) {
    console.error(`[MessageCleanupJob] Invalid cron schedule "${env.cleanupCronSchedule}".`);
    return null;
  }

  cleanupTask = cron.schedule(
    env.cleanupCronSchedule,
    () => {
      runMessageCleanup();
    },
    {
      scheduled: true,
      timezone: IST_TIMEZONE
    }
  );

  console.info(
    `[MessageCleanupJob] Scheduled (${env.cleanupCronSchedule}, timezone=${IST_TIMEZONE})`
  );
  return cleanupTask;
};

const stopMessageCleanupJob = () => {
  if (cleanupTask) {
    cleanupTask.stop();
    cleanupTask = null;
  }
};

module.exports = {
  runMessageCleanup,
  startMessageCleanupJob,
  stopMessageCleanupJob
};
