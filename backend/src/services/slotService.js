const Appointment = require('../models/Appointment');

/**
 * Computes bookable slots for a doctor on a given calendar date (local clinic
 * date, "YYYY-MM-DD"), based on:
 *   - the doctor's workingHours entry for that weekday
 *   - slotDurationMinutes
 *   - existing appointments in status held/booked (excluded)
 *   - the doctor's leave list (returns [] if the date is a leave day)
 *
 * All slot times are computed and stored in UTC (Date objects); the caller
 * (frontend) is responsible for local display formatting.
 */
const getAvailableSlots = async (doctor, dateStr) => {
  if (doctor.leaves.some((l) => l.date === dateStr)) {
    return [];
  }

  const date = new Date(`${dateStr}T00:00:00.000Z`);
  const dayOfWeek = date.getUTCDay();
  const workingHour = doctor.workingHours.find((wh) => wh.dayOfWeek === dayOfWeek);
  if (!workingHour) return [];

  const [startH, startM] = workingHour.startTime.split(':').map(Number);
  const [endH, endM] = workingHour.endTime.split(':').map(Number);

  const dayStart = new Date(date);
  dayStart.setUTCHours(startH, startM, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setUTCHours(endH, endM, 0, 0);

  const duration = doctor.slotDurationMinutes;
  const allSlots = [];
  let cursor = new Date(dayStart);
  while (cursor.getTime() + duration * 60000 <= dayEnd.getTime()) {
    const slotEnd = new Date(cursor.getTime() + duration * 60000);
    allSlots.push({ start: new Date(cursor), end: slotEnd });
    cursor = slotEnd;
  }

  // Exclude slots that are already held (temporarily locked) or booked.
  const dayRangeStart = dayStart;
  const dayRangeEnd = dayEnd;
  const takenAppointments = await Appointment.find({
    doctor: doctor._id,
    slotStart: { $gte: dayRangeStart, $lt: dayRangeEnd },
    status: { $in: ['held', 'booked'] },
  }).select('slotStart');

  const takenTimes = new Set(takenAppointments.map((a) => a.slotStart.getTime()));

  const now = new Date();
  return allSlots
    .filter((s) => !takenTimes.has(s.start.getTime()) && s.start.getTime() > now.getTime())
    .map((s) => ({ start: s.start, end: s.end }));
};

module.exports = { getAvailableSlots };
