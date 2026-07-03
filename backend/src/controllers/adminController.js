const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const emailService = require('../services/emailService');
const calendarService = require('../services/calendarService');
const { ROLES, APPOINTMENT_STATUS } = require('../config/constants');

// @route POST /api/admin/doctors  - create a doctor account + profile
const createDoctor = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    specialisation,
    qualifications,
    experienceYears,
    bio,
    consultationFee,
    slotDurationMinutes,
    workingHours,
  } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'A user with this email already exists');

  const user = await User.create({ name, email, password, phone, role: ROLES.DOCTOR });
  const doctor = await Doctor.create({
    user: user._id,
    specialisation,
    qualifications,
    experienceYears,
    bio,
    consultationFee,
    slotDurationMinutes,
    workingHours: workingHours || [],
  });

  res.status(201).json(new ApiResponse(201, { doctor: { ...doctor.toObject(), user: user.toSafeObject() } }, 'Doctor created'));
});

// @route GET /api/admin/doctors
const listDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find().populate('user', '-password').sort('-createdAt');
  res.status(200).json(new ApiResponse(200, { doctors }));
});

// @route GET /api/admin/doctors/:id
const getDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('user', '-password');
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  res.status(200).json(new ApiResponse(200, { doctor }));
});

// @route PUT /api/admin/doctors/:id  - update profile, working hours, slot duration
const updateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  const editable = [
    'specialisation',
    'qualifications',
    'experienceYears',
    'bio',
    'consultationFee',
    'slotDurationMinutes',
    'workingHours',
    'isActive',
  ];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) doctor[field] = req.body[field];
  });
  await doctor.save();

  if (req.body.name || req.body.phone) {
    await User.findByIdAndUpdate(doctor.user, {
      ...(req.body.name && { name: req.body.name }),
      ...(req.body.phone && { phone: req.body.phone }),
    });
  }

  res.status(200).json(new ApiResponse(200, { doctor }, 'Doctor updated'));
});

// @route DELETE /api/admin/doctors/:id  - deactivate (soft delete)
const deactivateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  doctor.isActive = false;
  await doctor.save();
  await User.findByIdAndUpdate(doctor.user, { isActive: false });
  res.status(200).json(new ApiResponse(200, null, 'Doctor deactivated'));
});

/**
 * @route POST /api/admin/doctors/:id/leave
 * Marks the doctor on leave for a date. If bookings already exist on that
 * date, they are cancelled and affected patients are notified via email
 * (and their calendar event, if any, is deleted) - per assignment requirement:
 * "When a doctor is marked on leave for a date with existing bookings,
 *  affected patients must be notified."
 */
const addLeave = asyncHandler(async (req, res) => {
  const { date, reason } = req.body; // date: "YYYY-MM-DD"
  if (!date) throw new ApiError(400, 'date is required (YYYY-MM-DD)');

  const doctor = await Doctor.findById(req.params.id).populate('user');
  if (!doctor) throw new ApiError(404, 'Doctor not found');

  if (doctor.leaves.some((l) => l.date === date)) {
    throw new ApiError(409, 'Leave already recorded for this date');
  }
  doctor.leaves.push({ date, reason });
  await doctor.save();

  const dayStart = new Date(`${date}T00:00:00.000Z`);
  const dayEnd = new Date(`${date}T23:59:59.999Z`);
  const affectedAppointments = await Appointment.find({
    doctor: doctor._id,
    slotStart: { $gte: dayStart, $lte: dayEnd },
    status: APPOINTMENT_STATUS.BOOKED,
  }).populate({ path: 'patient', populate: { path: 'user' } });

  const notified = [];
  for (const appt of affectedAppointments) {
    appt.status = APPOINTMENT_STATUS.CANCELLED;
    appt.cancellationReason = `Doctor on leave: ${reason || 'unspecified'}`;
    appt.cancelledBy = 'system';
    await appt.save();

    // Best-effort calendar cleanup - never block the notification flow on this.
    if (appt.googleCalendar?.eventId) {
      await calendarService
        .deleteEvent({
          eventId: appt.googleCalendar.eventId,
          patientEventId: appt.googleCalendar.patientEventId,
        })
        .catch(() => {});
    }

    const dateTimeStr = appt.slotStart.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    await emailService.queueAndSend({
      type: 'leave_notice',
      to: appt.patient.user.email,
      subject: 'Your appointment has been cancelled due to doctor leave',
      html: emailService.templates.leaveNotice({
        recipientName: appt.patient.user.name,
        doctorName: doctor.user.name,
        dateTimeStr,
      }),
      relatedAppointment: appt._id,
    });
    notified.push(appt.patient.user.email);
  }

  res
    .status(200)
    .json(new ApiResponse(200, { doctor, cancelledAppointments: affectedAppointments.length, notified }, 'Leave recorded and affected patients notified'));
});

// @route DELETE /api/admin/doctors/:id/leave/:date
const removeLeave = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  doctor.leaves = doctor.leaves.filter((l) => l.date !== req.params.date);
  await doctor.save();
  res.status(200).json(new ApiResponse(200, { doctor }, 'Leave removed'));
});

// @route GET /api/admin/patients
const listPatients = asyncHandler(async (req, res) => {
  const patients = await Patient.find().populate('user', '-password').sort('-createdAt');
  res.status(200).json(new ApiResponse(200, { patients }));
});

// @route GET /api/admin/dashboard  - summary stats
const dashboardStats = asyncHandler(async (req, res) => {
  const [doctorCount, patientCount, appointmentCount, todayCount] = await Promise.all([
    Doctor.countDocuments({ isActive: true }),
    Patient.countDocuments(),
    Appointment.countDocuments({ status: APPOINTMENT_STATUS.BOOKED }),
    Appointment.countDocuments({
      status: APPOINTMENT_STATUS.BOOKED,
      slotStart: { $gte: new Date(new Date().setUTCHours(0, 0, 0, 0)), $lt: new Date(new Date().setUTCHours(23, 59, 59, 999)) },
    }),
  ]);
  res.status(200).json(new ApiResponse(200, { doctorCount, patientCount, appointmentCount, todayCount }));
});

module.exports = {
  createDoctor,
  listDoctors,
  getDoctor,
  updateDoctor,
  deactivateDoctor,
  addLeave,
  removeLeave,
  listPatients,
  dashboardStats,
};
