const express = require('express');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ROLES } = require('../config/constants');
const ctrl = require('../controllers/doctorController');

const router = express.Router();

// ---- Public (patients browsing doctors do not need doctor-role auth, just to be logged in) ----
router.get('/', protect, ctrl.searchDoctors);
router.get('/:id', protect, ctrl.getDoctorPublic);
router.get('/:id/slots', protect, ctrl.getSlots);

// ---- Doctor-only "my dashboard" routes ----
router.get('/me/profile', protect, authorize(ROLES.DOCTOR), ctrl.getMyProfile);
router.put('/me/profile', protect, authorize(ROLES.DOCTOR), ctrl.updateMyProfile);
router.get('/me/appointments', protect, authorize(ROLES.DOCTOR), ctrl.getMyAppointments);
router.get('/me/appointments/:id', protect, authorize(ROLES.DOCTOR), ctrl.getMyAppointmentById);
router.post('/me/appointments/:id/visit', protect, authorize(ROLES.DOCTOR), ctrl.submitVisit);
router.post(
  '/me/appointments/:id/regenerate-pre-visit-summary',
  protect,
  authorize(ROLES.DOCTOR),
  ctrl.regeneratePreVisitSummary
);

module.exports = router;
