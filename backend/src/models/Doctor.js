const mongoose = require('mongoose');

// workingHours: one entry per weekday (0=Sunday..6=Saturday) the doctor is available.
// Days not present in the array are treated as non-working days.
const workingHourSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true }, // "09:00"
    endTime: { type: String, required: true }, // "17:00"
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialisation: { type: String, required: true, trim: true, index: true },
    qualifications: { type: String, trim: true },
    experienceYears: { type: Number, default: 0 },
    bio: { type: String, trim: true },
    consultationFee: { type: Number, default: 0 },
    slotDurationMinutes: { type: Number, required: true, default: 15, min: 5, max: 120 },
    workingHours: { type: [workingHourSchema], default: [] },
    // Days off explicitly listed (leave, holidays). Recurring per-week off days
    // are simply days absent from workingHours.
    leaves: [
      {
        date: { type: String, required: true }, // "YYYY-MM-DD"
        reason: { type: String, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

doctorSchema.index({ specialisation: 1, isActive: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
