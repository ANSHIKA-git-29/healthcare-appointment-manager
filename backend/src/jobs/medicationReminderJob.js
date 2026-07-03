const cron = require('node-cron');
const MedicationReminder = require('../models/MedicationReminder');
const Patient = require('../models/Patient');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const runMedicationReminders = async () => {
  const due = await MedicationReminder.find({
    sent: false,
    cancelled: false,
    scheduledAt: { $lte: new Date() },
  })
    .limit(200) // batch size guard
    .populate({ path: 'patient', populate: { path: 'user', select: 'name email' } });

  if (!due.length) return;
  logger.info(`[MedicationReminderJob] Processing ${due.length} due reminder(s)`);

  for (const reminder of due) {
    if (!reminder.patient?.user?.email) {
      reminder.sent = true; // nothing we can do - avoid retrying forever
      reminder.sentAt = new Date();
      await reminder.save();
      continue;
    }

    await emailService.queueAndSend({
      type: 'medication_reminder',
      to: reminder.patient.user.email,
      subject: `Medication Reminder: ${reminder.medicineName}`,
      html: emailService.templates.medicationReminder({
        recipientName: reminder.patient.user.name,
        medicineName: reminder.medicineName,
        dosage: reminder.dosage,
        instructions: reminder.instructions,
      }),
      relatedAppointment: reminder.appointment,
    });

    reminder.sent = true;
    reminder.sentAt = new Date();
    await reminder.save();
  }
};

const start = () => {
  const schedule = process.env.MEDICATION_REMINDER_CRON || '*/15 * * * *';
  cron.schedule(schedule, () => {
    runMedicationReminders().catch((err) => logger.error('[MedicationReminderJob] failed:', err.message));
  });
  logger.info(`[MedicationReminderJob] scheduled with cron "${schedule}"`);
};

module.exports = { start, runMedicationReminders };
