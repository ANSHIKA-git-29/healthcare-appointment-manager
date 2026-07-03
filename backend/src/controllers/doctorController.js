const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const MedicationReminder = require('../models/MedicationReminder');
const slotService = require('../services/slotService');
const aiService = require('../services/aiService');
const { APPOINTMENT_STATUS } = require('../config/constants');

// @route GET /api/doctors  (public search - patients browse doctors)
// query params: specialisation, search
const searchDoctors = asyncHandler(async (req, res) => {
  const { specialisation, search } = req.query;
  const filter = { isActive: true };
  if (specialisation) filter.specialisation = new RegExp(specialisation, 'i');

  let query = Doctor.find(filter).populate('user', 'name email phone');
  const doctors = await query;

  const filtered = search
    ? doctors.filter(
        (d) =>
          d.user.name.toLowerCase().includes(search.toLowerCase()) ||
          d.specialisation.toLowerCase().includes(search.toLowerCase())
      )
    : doctors;

  res.status(200).json(new ApiResponse(200, { doctors: filtered }));
});

// @route GET /api/doctors/:id
const getDoctorPublic = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ _id: req.params.id, isActive: true }).populate('user', 'name email phone');
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  res.status(200).json(new ApiResponse(200, { doctor }));
});

// @route GET /api/doctors/:id/slots?date=YYYY-MM-DD
const getSlots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ApiError(400, 'A valid date query param is required (YYYY-MM-DD)');
  }
  const doctor = await Doctor.findOne({ _id: req.params.id, isActive: true });
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  const slots = await slotService.getAvailableSlots(doctor, date);
  res.status(200).json(new ApiResponse(200, { slots }));
});

// @route GET /api/doctor/me/profile  (the logged-in doctor's own profile)
const getMyProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id }).populate('user', '-password');
  if (!doctor) throw new ApiError(404, 'Doctor profile not found');
  res.status(200).json(new ApiResponse(200, { doctor }));
});

// @route PUT /api/doctor/me/profile  (doctor edits their own working hours/slot duration/bio)
const updateMyProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found');

  const editable = ['bio', 'qualifications', 'experienceYears', 'consultationFee', 'slotDurationMinutes', 'workingHours'];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) doctor[field] = req.body[field];
  });
  await doctor.save();
  res.status(200).json(new ApiResponse(200, { doctor }, 'Profile updated'));
});

// @route GET /api/doctor/me/appointments?status=&date=
const getMyAppointments = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found');

  const filter = { doctor: doctor._id, status: { $ne: APPOINTMENT_STATUS.HELD } };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.date) {
    const start = new Date(`${req.query.date}T00:00:00.000Z`);
    const end = new Date(`${req.query.date}T23:59:59.999Z`);
    filter.slotStart = { $gte: start, $lte: end };
  }

  const appointments = await Appointment.find(filter)
    .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
    .sort('slotStart');

  res.status(200).json(new ApiResponse(200, { appointments }));
});

// @route GET /api/doctor/me/appointments/:id
const getMyAppointmentById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  const appointment = await Appointment.findOne({ _id: req.params.id, doctor: doctor._id }).populate({
    path: 'patient',
    populate: { path: 'user', select: 'name email phone' },
  });
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  res.status(200).json(new ApiResponse(200, { appointment }));
});

/**
 * @route POST /api/doctor/me/appointments/:id/visit
 * Doctor submits clinical notes + diagnosis + prescription after a visit.
 * Triggers: AI post-visit summary generation (graceful fallback on failure),
 * medication reminder scheduling, marks appointment completed.
 */
const submitVisit = asyncHandler(async (req, res) => {
  const { clinicalNotes, diagnosis, prescription } = req.body;
  if (!clinicalNotes) throw new ApiError(400, 'clinicalNotes is required');

  const doctor = await Doctor.findOne({ user: req.user._id });
  const appointment = await Appointment.findOne({ _id: req.params.id, doctor: doctor._id });
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (appointment.status !== APPOINTMENT_STATUS.BOOKED) {
    throw new ApiError(400, `Cannot submit visit notes for an appointment with status '${appointment.status}'`);
  }

  appointment.clinicalNotes = clinicalNotes;
  appointment.diagnosis = diagnosis;
  appointment.prescription = prescription || [];
  appointment.status = APPOINTMENT_STATUS.COMPLETED;

  // AI post-visit summary - never let an AI failure block marking the visit complete.
  appointment.aiPostVisitSummary = await aiService.generatePostVisitSummary(clinicalNotes, prescription || []);

  await appointment.save();

  // Schedule medication reminders based on prescription frequency.
  if (Array.isArray(prescription) && prescription.length) {
    const reminderDocs = [];
    const visitEnd = appointment.slotEnd || new Date();
    prescription.forEach((p) => {
      const intervalHours = 24 / p.frequencyPerDay;
      for (let day = 0; day < p.durationDays; day += 1) {
        for (let dose = 0; dose < p.frequencyPerDay; dose += 1) {
          const scheduledAt = new Date(visitEnd.getTime() + day * 24 * 60 * 60 * 1000 + dose * intervalHours * 60 * 60 * 1000);
          reminderDocs.push({
            appointment: appointment._id,
            patient: appointment.patient,
            medicineName: p.medicineName,
            dosage: p.dosage,
            instructions: p.instructions,
            scheduledAt,
          });
        }
      }
    });
    if (reminderDocs.length) await MedicationReminder.insertMany(reminderDocs);
  }

  res.status(200).json(new ApiResponse(200, { appointment }, 'Visit notes submitted and patient summary generated'));
});

// @route POST /api/doctor/me/appointments/:id/regenerate-pre-visit-summary
// Allows a doctor to retry AI summary generation if it failed earlier.
const regeneratePreVisitSummary = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  const appointment = await Appointment.findOne({ _id: req.params.id, doctor: doctor._id });
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (!appointment.symptoms) throw new ApiError(400, 'No symptoms recorded for this appointment');

  appointment.aiPreVisitSummary = await aiService.generatePreVisitSummary(appointment.symptoms);
  await appointment.save();
  res.status(200).json(new ApiResponse(200, { appointment }, 'Pre-visit summary regenerated'));
});

module.exports = {
  searchDoctors,
  getDoctorPublic,
  getSlots,
  getMyProfile,
  updateMyProfile,
  getMyAppointments,
  getMyAppointmentById,
  submitVisit,
  regeneratePreVisitSummary,
};
