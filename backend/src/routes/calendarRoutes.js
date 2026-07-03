const express = require('express');
const { calendarOAuthCallback } = require('../controllers/patientController');

const router = express.Router();

// Google redirects here after the user grants calendar consent - no auth
// middleware since the request comes from Google's servers, not our SPA.
// The `state` param carries the userId so we know whose Patient doc to update.
router.get('/oauth/callback', calendarOAuthCallback);

module.exports = router;
