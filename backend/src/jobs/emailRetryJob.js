const cron = require('node-cron');
const EmailLog = require('../models/EmailLog');
const emailService = require('../services/emailService');
const { EMAIL_STATUS } = require('../config/constants');
const logger = require('../utils/logger');

const runEmailRetry = async () => {
  const pending = await EmailLog.find({
    status: EMAIL_STATUS.PENDING,
    nextAttemptAt: { $lte: new Date() },
    attempts: { $lt: 5 },
  }).limit(100);

  if (!pending.length) return;
  logger.info(`[EmailRetryJob] Retrying ${pending.length} email(s)`);

  for (const logDoc of pending) {
    await emailService.attemptSend(logDoc);
  }
};

const start = () => {
  const schedule = process.env.EMAIL_RETRY_CRON || '*/10 * * * *';
  cron.schedule(schedule, () => {
    runEmailRetry().catch((err) => logger.error('[EmailRetryJob] failed:', err.message));
  });
  logger.info(`[EmailRetryJob] scheduled with cron "${schedule}"`);
};

module.exports = { start, runEmailRetry };
