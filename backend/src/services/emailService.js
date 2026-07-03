const nodemailer = require('nodemailer');
const EmailLog = require('../models/EmailLog');
const { EMAIL_STATUS } = require('../config/constants');
const logger = require('../utils/logger');

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  return transporter;
};

/**
 * Queue an email by writing an EmailLog row (status: pending) and attempting
 * an immediate send. If the immediate send fails, the row remains "pending"
 * (or is marked "failed" after maxAttempts) and the background retry job
 * (jobs/emailRetry.js) will pick it up. Callers never need to handle SMTP
 * failures themselves - this function never throws.
 */
const queueAndSend = async ({ type, to, subject, html, relatedAppointment }) => {
  let logDoc;
  try {
    logDoc = await EmailLog.create({ type, to, subject, html, relatedAppointment });
  } catch (err) {
    // Even the DB write failed - log and give up gracefully, don't crash the caller flow.
    logger.error('Failed to create EmailLog entry', err.message);
    return { queued: false, sent: false };
  }

  const sent = await attemptSend(logDoc);
  return { queued: true, sent };
};

const attemptSend = async (logDoc) => {
  try {
    const mailer = getTransporter();
    await mailer.sendMail({
      from: process.env.EMAIL_FROM,
      to: logDoc.to,
      subject: logDoc.subject,
      html: logDoc.html,
    });

    logDoc.status = EMAIL_STATUS.SENT;
    logDoc.sentAt = new Date();
    logDoc.attempts += 1;
    await logDoc.save();
    return true;
  } catch (err) {
    logger.error(`Email send failed (to=${logDoc.to}, type=${logDoc.type}):`, err.message);
    logDoc.attempts += 1;
    logDoc.lastError = err.message;
    // Exponential-ish backoff: 2, 4, 8, 16 minutes...
    const backoffMinutes = Math.pow(2, logDoc.attempts);
    logDoc.nextAttemptAt = new Date(Date.now() + backoffMinutes * 60 * 1000);
    logDoc.status = logDoc.attempts >= logDoc.maxAttempts ? EMAIL_STATUS.FAILED : EMAIL_STATUS.PENDING;
    await logDoc.save();
    return false;
  }
};

// ---- Templates ----

const layout = (title, bodyHtml) => `
  <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
    <div style="background:#0f766e; padding: 20px 24px; border-radius: 8px 8px 0 0;">
      <h2 style="color:#fff; margin:0;">${title}</h2>
    </div>
    <div style="border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
      ${bodyHtml}
      <p style="margin-top: 24px; font-size: 12px; color: #6b7280;">
        This is an automated message from the Clinic Appointment Manager. Please do not reply directly to this email.
      </p>
    </div>
  </div>
`;

const templates = {
  bookingConfirmation: ({ recipientName, doctorName, dateTimeStr, specialisation }) =>
    layout(
      'Appointment Confirmed',
      `<p>Hi ${recipientName},</p>
       <p>Your appointment has been confirmed.</p>
       <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
         <tr><td style="padding:6px 0; color:#6b7280;">Doctor</td><td style="padding:6px 0;"><strong>${doctorName}</strong> (${specialisation})</td></tr>
         <tr><td style="padding:6px 0; color:#6b7280;">Date & Time</td><td style="padding:6px 0;"><strong>${dateTimeStr}</strong></td></tr>
       </table>
       <p>A calendar invite has been sent separately. You'll receive a reminder before your visit.</p>`
    ),
  reminder: ({ recipientName, doctorName, dateTimeStr }) =>
    layout(
      'Appointment Reminder',
      `<p>Hi ${recipientName},</p>
       <p>This is a reminder of your upcoming appointment with <strong>${doctorName}</strong> on <strong>${dateTimeStr}</strong>.</p>`
    ),
  cancellation: ({ recipientName, doctorName, dateTimeStr, reason }) =>
    layout(
      'Appointment Cancelled',
      `<p>Hi ${recipientName},</p>
       <p>Your appointment with <strong>${doctorName}</strong> scheduled for <strong>${dateTimeStr}</strong> has been cancelled.</p>
       ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
       <p>Please book a new slot at your convenience.</p>`
    ),
  medicationReminder: ({ recipientName, medicineName, dosage, instructions }) =>
    layout(
      'Medication Reminder',
      `<p>Hi ${recipientName},</p>
       <p>It's time to take your medication:</p>
       <table style="width:100%; border-collapse: collapse; margin: 16px 0;">
         <tr><td style="padding:6px 0; color:#6b7280;">Medicine</td><td style="padding:6px 0;"><strong>${medicineName}</strong></td></tr>
         ${dosage ? `<tr><td style="padding:6px 0; color:#6b7280;">Dosage</td><td style="padding:6px 0;">${dosage}</td></tr>` : ''}
         ${instructions ? `<tr><td style="padding:6px 0; color:#6b7280;">Instructions</td><td style="padding:6px 0;">${instructions}</td></tr>` : ''}
       </table>`
    ),
  leaveNotice: ({ recipientName, doctorName, dateTimeStr }) =>
    layout(
      'Appointment Affected by Doctor Leave',
      `<p>Hi ${recipientName},</p>
       <p>Unfortunately, <strong>${doctorName}</strong> is on leave on the date of your scheduled appointment (<strong>${dateTimeStr}</strong>).</p>
       <p>Your appointment has been cancelled. We're sorry for the inconvenience - please book a new slot at your convenience.</p>`
    ),
};

module.exports = { queueAndSend, attemptSend, templates };
