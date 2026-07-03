const mongoose = require('mongoose');
const { APPOINTMENT_STATUS, URGENCY } = require('../config/constants');

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    slotStart: { type: Date, required: true }, // exact appointment start (UTC)
    slotEnd: { type: Date, required: true },
    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.HELD,
      index: true,
    },
    // A short-lived hold is created the instant a patient selects a slot so two
    // patients cannot both walk through the booking flow for the same slot.
    // The hold auto-expires (see holdExpiresAt) unless confirmed in time.
    holdExpiresAt: { type: Date },

    // ---- Pre-visit ----
    symptoms: { type: String, trim: true },
    symptomOnsetDays: { type: Number },
    aiPreVisitSummary: {
      urgency: { type: String, enum: Object.values(URGENCY) },
      chiefComplaint: { type: String },
      suggestedQuestions: { type: [String], default: [] },
      raw: { type: String }, // raw LLM output, kept for audit / debugging
      generatedAt: { type: Date },
      failed: { type: Boolean, default: false },
    },

    // ---- Post-visit ----
    clinicalNotes: { type: String, trim: true },
    diagnosis: { type: String, trim: true },
    prescription: [
      {
        medicineName: { type: String, required: true, trim: true },
        dosage: { type: String, trim: true }, // e.g. "500mg"
        frequencyPerDay: { type: Number, required: true, min: 1, max: 6 },
        durationDays: { type: Number, required: true, min: 1 },
        instructions: { type: String, trim: true }, // e.g. "after food"
      },
    ],
    aiPostVisitSummary: {
      text: { type: String },
      medicationSchedule: { type: String },
      followUpSteps: { type: String },
      raw: { type: String },
      generatedAt: { type: Date },
      failed: { type: Boolean, default: false },
    },

    // ---- Cancellation / leave-triggered changes ----
    cancellationReason: { type: String, trim: true },
    cancelledBy: { type: String, enum: ['patient', 'doctor', 'admin', 'system'] },

    // ---- Google Calendar linkage ----
    googleCalendar: {
      eventId: { type: String },
      patientEventId: { type: String },
      htmlLink: { type: String },
      synced: { type: Boolean, default: false },
      lastError: { type: String },
    },
  },
  { timestamps: true }
);

// CRITICAL for double-booking prevention: a partial unique index means MongoDB
// itself rejects a second "held" or "booked" appointment for the same doctor
// at the same slotStart, even under concurrent requests. This is enforced at
// the storage engine level, not in application code, so it is safe against
// race conditions that a "check then insert" approach in JS would miss.
appointmentSchema.index(
  { doctor: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['held', 'booked'] },
    },
  }
);

appointmentSchema.index({ patient: 1, slotStart: -1 });
appointmentSchema.index({ holdExpiresAt: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
