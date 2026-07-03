const mongoose = require('mongoose');

// Generated once when a doctor submits a prescription. Each row is a single
// scheduled reminder instance (e.g. "Day 2, Dose 3 of Amoxicillin 500mg").
// The background job simply queries for due, unsent reminders every tick -
// no in-memory scheduling, so it survives server restarts.
const medicationReminderSchema = new mongoose.Schema(
  {
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    medicineName: { type: String, required: true },
    dosage: { type: String },
    instructions: { type: String },
    scheduledAt: { type: Date, required: true, index: true },
    sent: { type: Boolean, default: false },
    sentAt: { type: Date },
    cancelled: { type: Boolean, default: false }, // set true if appointment/prescription is later cancelled
  },
  { timestamps: true }
);

medicationReminderSchema.index({ sent: 1, cancelled: 1, scheduledAt: 1 });

module.exports = mongoose.model('MedicationReminder', medicationReminderSchema);
