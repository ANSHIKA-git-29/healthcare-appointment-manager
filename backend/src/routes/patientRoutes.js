const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ROLES } = require('../config/constants');
const ctrl = require('../controllers/patientController');

const router = express.Router();

router.use(protect, authorize(ROLES.PATIENT));

router.get('/me/profile', ctrl.getMyProfile);
router.put('/me/profile', ctrl.updateMyProfile);

router.post(
  '/me/appointments/hold',
  [body('doctorId').notEmpty(), body('slotStart').notEmpty()],
  validate,
  ctrl.holdSlot
);
router.post(
  '/me/appointments/:id/confirm',
  [body('symptoms').trim().notEmpty().withMessage('Please describe your symptoms')],
  validate,
  ctrl.confirmBooking
);
router.get('/me/appointments', ctrl.getMyAppointments);
router.get('/me/appointments/:id', ctrl.getMyAppointmentById);
router.delete('/me/appointments/:id', ctrl.cancelAppointment);

router.get('/me/calendar/connect', ctrl.getCalendarConnectUrl);

module.exports = router;
