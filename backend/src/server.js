require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const medicationReminderJob = require('./jobs/medicationReminderJob');
const emailRetryJob = require('./jobs/emailRetryJob');
const appointmentReminderJob = require('./jobs/appointmentReminderJob');

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  // Background jobs - each schedules itself independently via node-cron and
  // never throws out of its own runner (errors are caught inside).
  medicationReminderJob.start();
  emailRetryJob.start();
  appointmentReminderJob.start();

  const server = app.listen(PORT, () => {
    logger.info(`Server listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  process.on('unhandledRejection', (err) => {
    logger.error('Unhandled Rejection:', err);
    server.close(() => process.exit(1));
  });
};

start();
