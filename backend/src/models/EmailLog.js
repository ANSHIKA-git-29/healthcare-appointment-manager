const mongoose = require('mongoose');
const { EMAIL_TYPES, EMAIL_STATUS } = require('../config/constants');

// Every outbound email is recorded here BEFORE sending is attempted. This
// gives us: (1) a retry queue for the background job when SMTP fails,
// (2) an audit trail, (3) idempotency - we never send the same logical
// notification twice for the same appointment.
const emailLogSchema = new mongoose.Schema(
  {
    type: { type: String, enum: Object.values(EMAIL_TYPES), required: true },
    to: { type: String, required: true },
    subject: { type: String, required: true },
    html: { type: String, required: true },
    relatedAppointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    status: { type: String, enum: Object.values(EMAIL_STATUS), default: EMAIL_STATUS.PENDING },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    lastError: { type: String },
    sentAt: { type: Date },
    nextAttemptAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

emailLogSchema.index({ status: 1, nextAttemptAt: 1 });

module.exports = mongoose.model('EmailLog', emailLogSchema);
