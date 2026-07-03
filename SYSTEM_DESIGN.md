# System Design Write-up

## 1. Double-Booking Prevention

The core guarantee — two patients can never end up booked into the same doctor slot — is enforced
at the **database level**, not in application code. The `Appointment` collection has a partial
unique index:

```js
appointmentSchema.index(
  { doctor: 1, slotStart: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['held', 'booked'] } } }
);
```

This means MongoDB itself rejects a second document for the same `(doctor, slotStart)` pair as
long as an existing document is in `held` or `booked` status. Cancelled/completed appointments are
excluded from the constraint, so a slot becomes bookable again once its prior occupant is
cancelled. A "check-then-insert" approach in JavaScript (query for existing bookings, then create
if none found) is inherently racy under concurrent requests — two requests can both pass the check
before either insert completes. Relying on the storage engine's atomic index instead closes that
window completely: the second concurrent `insert` fails with a duplicate-key error (`E11000`),
which the controller catches and translates into a friendly `409 Conflict` ("this slot was just
taken"). The frontend then prompts the patient to pick a different slot.

## 2. Slot Hold Mechanism

Booking is a two-step flow, mirroring the requirement that patients "fill a symptom form before
confirming":

1. **Hold** (`POST /appointments/hold`) — the instant a patient selects a slot, an `Appointment`
   document is created with `status: 'held'` and `holdExpiresAt = now + SLOT_HOLD_MINUTES` (default
   5 minutes). This immediately occupies the slot for double-booking purposes (see above), so no
   other patient can select it while this patient is filling out the symptom form.
2. **Confirm** (`POST /appointments/:id/confirm`) — the patient submits symptoms; the server
   validates the hold hasn't expired, generates the AI pre-visit summary, flips status to `booked`,
   and triggers email + calendar side effects.

If the patient abandons the flow, the hold is never manually confirmed. A cron job
(`jobs/appointmentReminderJob.js#expireStaleHolds`) runs periodically, finds `held` appointments
past their `holdExpiresAt`, and flips them to `cancelled`, releasing the slot. This also means a
client-side crash or closed tab can't permanently lock a slot — the system self-heals within one
cron interval. If a patient's hold has already expired by the time they submit the confirm step,
the API returns `410 Gone` and the frontend sends them back to slot selection rather than silently
booking a stale hold.

## 3. Doctor Leave Conflict Handling

When an admin marks a doctor on leave for a date (`POST /admin/doctors/:id/leave`), the handler:

1. Adds the date to `Doctor.leaves[]`, which the slot-computation service (`slotService.js`)
   checks first — a leave day returns zero available slots regardless of working hours, preventing
   *new* bookings.
2. Queries all `booked` appointments for that doctor within the leave date's 24-hour window.
3. For each affected appointment: cancels it (`status: cancelled`, `cancelledBy: 'system'`,
   reason recorded), deletes its Google Calendar event (best-effort), and queues a "leave notice"
   email to the patient.
4. Returns a count of affected appointments and notified patients to the admin UI, so leave-marking
   is transparent rather than a silent mass-cancellation.

This keeps leave handling a single atomic admin action instead of requiring the admin to manually
find and cancel each conflicting booking.

## 4. Notification Failure Handling

Every outbound email is first written to an `EmailLog` document (`status: pending`) *before* the
SMTP send is attempted, then an immediate send is tried. Two outcomes:

- **Success** → log marked `sent`, `sentAt` recorded. Done.
- **Failure** (SMTP timeout, auth error, etc.) → the log stays `pending` (or moves to `failed` after
  `maxAttempts`, default 5) with an exponential backoff `nextAttemptAt` (2, 4, 8, 16... minutes).
  Nothing is thrown back to the calling request — booking, cancellation, and leave flows all
  complete successfully even if the email provider is temporarily down.

A background job (`jobs/emailRetryJob.js`) runs every 10 minutes (configurable), queries for
`pending` logs whose `nextAttemptAt` has passed, and retries them via the same `attemptSend`
function used for the initial attempt — so retry logic isn't duplicated. This gives at-least-once
delivery semantics without blocking any user-facing request on SMTP latency or availability, and
gives the team a queryable audit trail (`EmailLog`) of every notification the system has ever
attempted to send, including failures and their error messages — useful both for debugging and for
proving delivery for compliance purposes in a healthcare context. The same fire-and-forget-with-log
pattern is applied to Google Calendar sync (`googleCalendar.lastError` field on the appointment) so
a Calendar API outage similarly never blocks a booking.
