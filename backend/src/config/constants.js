module.exports = {
  ROLES: {
    ADMIN: 'admin',
    DOCTOR: 'doctor',
    PATIENT: 'patient',
  },
  APPOINTMENT_STATUS: {
    HELD: 'held', // temporary slot hold during booking flow
    BOOKED: 'booked',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    NO_SHOW: 'no_show',
  },
  URGENCY: {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
  },
  EMAIL_TYPES: {
    BOOKING_CONFIRMATION: 'booking_confirmation',
    REMINDER: 'reminder',
    CANCELLATION: 'cancellation',
    MEDICATION_REMINDER: 'medication_reminder',
    LEAVE_NOTICE: 'leave_notice',
  },
  EMAIL_STATUS: {
    PENDING: 'pending',
    SENT: 'sent',
    FAILED: 'failed',
  },
  SLOT_HOLD_MINUTES: parseInt(process.env.SLOT_HOLD_MINUTES || '5', 10),
};
