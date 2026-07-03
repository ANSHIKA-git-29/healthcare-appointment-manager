const { google } = require('googleapis');
const logger = require('../utils/logger');

const getOAuthClient = (refreshToken) => {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  client.setCredentials({ refresh_token: refreshToken });
  return client;
};

const isConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CLINIC_REFRESH_TOKEN);

/**
 * Creates a calendar event on the clinic's shared calendar (via the
 * clinic-level refresh token configured in .env), and additionally on the
 * patient's own calendar if they have connected their Google account
 * (Patient.google.refreshToken). Any failure here is caught and logged -
 * calendar sync is a "nice to have" layered on top of the booking, never a
 * blocker for it (per assignment: system must not break on integration failures).
 */
const createEvent = async ({ summary, description, start, end, attendeeEmails = [], patientRefreshToken }) => {
  const result = { clinicEventId: null, patientEventId: null, htmlLink: null, error: null };

  if (!isConfigured()) {
    result.error = 'Google Calendar not configured (missing env vars) - skipping sync.';
    logger.warn(result.error);
    return result;
  }

  const eventBody = {
    summary,
    description,
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
    attendees: attendeeEmails.map((email) => ({ email })),
    reminders: { useDefault: true },
  };

  try {
    const auth = getOAuthClient(process.env.GOOGLE_CLINIC_REFRESH_TOKEN);
    const calendar = google.calendar({ version: 'v3', auth });
    const { data } = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: eventBody,
      sendUpdates: 'all',
    });
    result.clinicEventId = data.id;
    result.htmlLink = data.htmlLink;
  } catch (err) {
    result.error = `Clinic calendar event creation failed: ${err.message}`;
    logger.error(result.error);
  }

  if (patientRefreshToken) {
    try {
      const auth = getOAuthClient(patientRefreshToken);
      const calendar = google.calendar({ version: 'v3', auth });
      const { data } = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: eventBody,
      });
      result.patientEventId = data.id;
    } catch (err) {
      logger.error(`Patient calendar event creation failed: ${err.message}`);
    }
  }

  return result;
};

const updateEvent = async ({ eventId, patientEventId, summary, description, start, end, patientRefreshToken }) => {
  if (!isConfigured() || !eventId) return { updated: false };

  const eventBody = {
    summary,
    description,
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
  };

  try {
    const auth = getOAuthClient(process.env.GOOGLE_CLINIC_REFRESH_TOKEN);
    const calendar = google.calendar({ version: 'v3', auth });
    await calendar.events.patch({ calendarId: 'primary', eventId, requestBody: eventBody, sendUpdates: 'all' });
  } catch (err) {
    logger.error(`Clinic calendar event update failed: ${err.message}`);
  }

  if (patientEventId && patientRefreshToken) {
    try {
      const auth = getOAuthClient(patientRefreshToken);
      const calendar = google.calendar({ version: 'v3', auth });
      await calendar.events.patch({ calendarId: 'primary', eventId: patientEventId, requestBody: eventBody });
    } catch (err) {
      logger.error(`Patient calendar event update failed: ${err.message}`);
    }
  }

  return { updated: true };
};

const deleteEvent = async ({ eventId, patientEventId, patientRefreshToken }) => {
  if (!isConfigured()) return { deleted: false };

  if (eventId) {
    try {
      const auth = getOAuthClient(process.env.GOOGLE_CLINIC_REFRESH_TOKEN);
      const calendar = google.calendar({ version: 'v3', auth });
      await calendar.events.delete({ calendarId: 'primary', eventId, sendUpdates: 'all' });
    } catch (err) {
      logger.error(`Clinic calendar event deletion failed: ${err.message}`);
    }
  }

  if (patientEventId && patientRefreshToken) {
    try {
      const auth = getOAuthClient(patientRefreshToken);
      const calendar = google.calendar({ version: 'v3', auth });
      await calendar.events.delete({ calendarId: 'primary', eventId: patientEventId });
    } catch (err) {
      logger.error(`Patient calendar event deletion failed: ${err.message}`);
    }
  }

  return { deleted: true };
};

// Builds the OAuth consent URL used by the "Connect Google Calendar" button on
// the patient dashboard (optional personal-calendar sync).
const getAuthUrl = (state) => {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/calendar.events'],
    state,
  });
};

const exchangeCodeForTokens = async (code) => {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  const { tokens } = await client.getToken(code);
  return tokens; // { refresh_token, access_token, ... }
};

module.exports = { createEvent, updateEvent, deleteEvent, getAuthUrl, exchangeCodeForTokens, isConfigured };
