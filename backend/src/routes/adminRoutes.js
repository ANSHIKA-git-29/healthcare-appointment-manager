const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ROLES } = require('../config/constants');
const ctrl = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get('/dashboard', ctrl.dashboardStats);

router.post(
  '/doctors',
  [
    body('name').trim().notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
    body('specialisation').trim().notEmpty(),
    body('slotDurationMinutes').optional().isInt({ min: 5, max: 120 }),
  ],
  validate,
  ctrl.createDoctor
);
router.get('/doctors', ctrl.listDoctors);
router.get('/doctors/:id', ctrl.getDoctor);
router.put('/doctors/:id', ctrl.updateDoctor);
router.delete('/doctors/:id', ctrl.deactivateDoctor);

router.post('/doctors/:id/leave', [body('date').matches(/^\d{4}-\d{2}-\d{2}$/)], validate, ctrl.addLeave);
router.delete('/doctors/:id/leave/:date', ctrl.removeLeave);

router.get('/patients', ctrl.listPatients);

module.exports = router;
