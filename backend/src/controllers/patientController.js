const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const aiService = require('../services/aiService');
const emailService = require('../services/emailService');
const calendarService = require('../services/calendarService');
const { APPOINTMENT_STATUS, SLOT_HOLD_MINUTES } = require('../config/constants');

// @route GET /api/patient/me/profile
const getMyProfile = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id }).populate('user', '-password');
  if (!patient) throw new ApiError(404, 'Patient profile not found');
  res.status(200).json(new ApiResponse(200, { patient }));
});

// @route PUT /api/patient/me/profile
const updateMyProfile = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found');

  const editable = ['dateOfBirth', 'gender', 'bloodGroup', 'address', 'emergencyContact', 'allergies'];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) patient[field] = req.body[field];
  });
  await patient.save();
  res.status(200).json(new ApiResponse(200, { patient }, 'Profile updated'));
});

/**
 * @route POST /api/patient/me/appointments/hold
 * Step 1 of booking: reserve a slot atomically. Relies on the partial unique
 * index (doctor + slotStart, status in [held, booked]) on the Appointment
 * model - if two patients race for the same slot, MongoDB's duplicate key
 * error (E11000) guarantees only one insert succeeds. We catch that specific
 * error and translate it into a friendly 409 response.
 */
const holdSlot = asyncHandler(async (req, res) => {
  const { doctorId, slotStart } = req.body;
  if (!doctorId || !slotStart) throw new ApiError(400, 'doctorId and slotStart are required');

  const doctor = await Doctor.findOne({ _id: doctorId, isActive: true });
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found');

  const start = new Date(slotStart);
  if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) {
    throw new ApiError(400, 'slotStart must be a valid future date/time');
  }
  const end = new Date(start.getTime() + doctor.slotDurationMinutes * 60000);

  let appointment;
  try {
    appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      slotStart: start,
      slotEnd: end,
      status: APPOINTMENT_STATUS.HELD,
      holdExpiresAt: new Date(Date.now() + SLOT_HOLD_MINUTES * 60000),
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'This slot was just taken by another patient. Please choose a different slot.');
    }
    throw err;
  }

  res
    .status(201)
    .json(new ApiResponse(201, { appointment, holdExpiresInMinutes: SLOT_HOLD_MINUTES }, 'Slot held. Please complete the symptom form to confirm.'));
});

/**
 * @route POST /api/patient/me/appointments/:id/confirm
 * Step 2 of booking: patient submits the symptom form, which triggers the AI
 * pre-visit summary, finalises the booking, sends the confirmation email, and
 * creates the Google Calendar event. All side effects are best-effort and
 * individually try/caught so a failure in one (e.g. AI or Calendar) never
 * rolls back the confirmed booking itself.
 */
const confirmBooking = asyncHandler(async (req, res) => {
  const { symptoms, symptomOnsetDays } = req.body;
  if (!symptoms) throw new ApiError(400, 'symptoms is required to confirm booking');

  const patient = await Patient.findOne({ user: req.user._id }).select('+google.refreshToken').populate('user');
  const appointment = await Appointment.findOne({ _id: req.params.id, patient: patient._id }).populate('doctor');
  if (!appointment) throw new ApiError(404, 'Held appointment not found');
  if (appointment.status !== APPOINTMENT_STATUS.HELD) {
    throw new ApiError(400, `Appointment is not in a held state (current: ${appointment.status})`);
  }
  if (appointment.holdExpiresAt && appointment.holdExpiresAt.getTime() < Date.now()) {
    appointment.status = APPOINTMENT_STATUS.CANCELLED;
    appointment.cancellationReason = 'Hold expired';
    appointment.cancelledBy = 'system';
    await appointment.save();
    throw new ApiError(410, 'Your slot hold has expired. Please select a slot again.');
  }

  await appointment.populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } });

  appointment.symptoms = symptoms;
  appointment.symptomOnsetDays = symptomOnsetDays;
  appointment.status = APPOINTMENT_STATUS.BOOKED;
  appointment.holdExpiresAt = undefined;

  // AI pre-visit summary - graceful fallback handled inside aiService.
  appointment.aiPreVisitSummary = await aiService.generatePreVisitSummary(symptoms);

  await appointment.save();

  const dateTimeStr = appointment.slotStart.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  // Email confirmations - best-effort, logged/retried by background job on failure.
  await emailService.queueAndSend({
    type: 'booking_confirmation',
    to: patient.user.email,
    subject: 'Appointment Confirmed',
    html: emailService.templates.bookingConfirmation({
      recipientName: patient.user.name,
      doctorName: appointment.doctor.user.name,
      specialisation: appointment.doctor.specialisation,
      dateTimeStr,
    }),
    relatedAppointment: appointment._id,
  });
  await emailService.queueAndSend({
    type: 'booking_confirmation',
    to: appointment.doctor.user.email,
    subject: 'New Appointment Booked',
    html: emailService.templates.bookingConfirmation({
      recipientName: appointment.doctor.user.name,
      doctorName: `you (booked by ${patient.user.name})`,
      specialisation: appointment.doctor.specialisation,
      dateTimeStr,
    }),
    relatedAppointment: appointment._id,
  });

  // Google Calendar - best-effort.
  const calendarResult = await calendarService.createEvent({
    summary: `Appointment: ${patient.user.name} with Dr. ${appointment.doctor.user.name}`,
    description: `Specialisation: ${appointment.doctor.specialisation}\nSymptoms: ${symptoms}`,
    start: appointment.slotStart,
    end: appointment.slotEnd,
    attendeeEmails: [patient.user.email, appointment.doctor.user.email],
    patientRefreshToken: patient.google?.refreshToken,
  });
  appointment.googleCalendar = {
    eventId: calendarResult.clinicEventId,
    patientEventId: calendarResult.patientEventId,
    htmlLink: calendarResult.htmlLink,
    synced: Boolean(calendarResult.clinicEventId),
    lastError: calendarResult.error,
  };
  await appointment.save();

  res.status(200).json(new ApiResponse(200, { appointment }, 'Appointment confirmed'));
});

// @route GET /api/patient/me/appointments?status=
const getMyAppointments = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found');

  const filter = { patient: patient._id, status: { $ne: APPOINTMENT_STATUS.HELD } };
  if (req.query.status) filter.status = req.query.status;

  const appointments = await Appointment.find(filter)
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name email phone' } })
    .sort('-slotStart');

  res.status(200).json(new ApiResponse(200, { appointments }));
});

// @route GET /api/patient/me/appointments/:id
const getMyAppointmentById = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  const appointment = await Appointment.findOne({ _id: req.params.id, patient: patient._id }).populate({
    path: 'doctor',
    populate: { path: 'user', select: 'name email phone' },
  });
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  res.status(200).json(new ApiResponse(200, { appointment }));
});

/**
 * @route DELETE /api/patient/me/appointments/:id
 * Cancels a held or booked appointment. For booked appointments, sends a
 * cancellation email and deletes the Google Calendar event.
 */
const cancelAppointment = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id }).populate('user');
  const appointment = await Appointment.findOne({ _id: req.params.id, patient: patient._id }).populate({
    path: 'doctor',
    populate: { path: 'user', select: 'name email' },
  });
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (![APPOINTMENT_STATUS.HELD, APPOINTMENT_STATUS.BOOKED].includes(appointment.status)) {
    throw new ApiError(400, `Cannot cancel an appointment with status '${appointment.status}'`);
  }

  const wasBooked = appointment.status === APPOINTMENT_STATUS.BOOKED;
  appointment.status = APPOINTMENT_STATUS.CANCELLED;
  appointment.cancellationReason = req.body.reason || 'Cancelled by patient';
  appointment.cancelledBy = 'patient';
  await appointment.save();

  if (wasBooked) {
    if (appointment.googleCalendar?.eventId) {
      await calendarService
        .deleteEvent({
          eventId: appointment.googleCalendar.eventId,
          patientEventId: appointment.googleCalendar.patientEventId,
          patientRefreshToken: patient.google?.refreshToken,
        })
        .catch(() => {});
    }
    const dateTimeStr = appointment.slotStart.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    await emailService.queueAndSend({
      type: 'cancellation',
      to: patient.user.email,
      subject: 'Appointment Cancelled',
      html: emailService.templates.cancellation({
        recipientName: patient.user.name,
        doctorName: appointment.doctor.user.name,
        dateTimeStr,
        reason: appointment.cancellationReason,
      }),
      relatedAppointment: appointment._id,
    });
    await emailService.queueAndSend({
      type: 'cancellation',
      to: appointment.doctor.user.email,
      subject: 'Appointment Cancelled by Patient',
      html: emailService.templates.cancellation({
        recipientName: appointment.doctor.user.name,
        doctorName: patient.user.name,
        dateTimeStr,
        reason: appointment.cancellationReason,
      }),
      relatedAppointment: appointment._id,
    });
  }

  res.status(200).json(new ApiResponse(200, { appointment }, 'Appointment cancelled'));
});

// @route GET /api/patient/me/calendar/connect  - returns Google OAuth consent URL
const getCalendarConnectUrl = asyncHandler(async (req, res) => {
  const url = calendarService.getAuthUrl(String(req.user._id));
  res.status(200).json(new ApiResponse(200, { url }));
});

// @route GET /api/calendar/oauth/callback  - Google redirects here after consent
const calendarOAuthCallback = asyncHandler(async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state) throw new ApiError(400, 'Missing OAuth code/state');

  const tokens = await calendarService.exchangeCodeForTokens(code);
  if (!tokens.refresh_token) {
    return res.redirect(`${process.env.CLIENT_URL}/patient/profile?calendar=error`);
  }

  const patient = await Patient.findOne({ user: state });
  if (patient) {
    patient.google = { refreshToken: tokens.refresh_token, connected: true };
    await patient.save();
  }
  res.redirect(`${process.env.CLIENT_URL}/patient/profile?calendar=connected`);
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  holdSlot,
  confirmBooking,
  getMyAppointments,
  getMyAppointmentById,
  cancelAppointment,
  getCalendarConnectUrl,
  calendarOAuthCallback,
};
