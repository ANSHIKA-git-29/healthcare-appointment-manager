const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
    bloodGroup: { type: String, trim: true },
    address: { type: String, trim: true },
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
    },
    allergies: { type: [String], default: [] },
    // Google Calendar OAuth tokens for the patient's personal calendar (optional).
    // If absent, events are still created on the clinic's shared calendar via
    // the service-level refresh token, so the feature degrades gracefully.
    google: {
      refreshToken: { type: String, select: false },
      connected: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Patient', patientSchema);
