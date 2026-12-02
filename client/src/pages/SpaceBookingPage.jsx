import { useState } from 'react';

const SPACES = [
  { id: 'study-room-a', name: 'Study Room A (4 seats)' },
  { id: 'study-room-b', name: 'Study Room B (6 seats)' },
  { id: 'quiet-reading-room', name: 'Quiet Reading Room' },
  { id: 'computer-lab', name: 'Computer Lab' },
  { id: 'group-discussion-room', name: 'Group Discussion Room (10 seats)' },
];
const OPENING_TIME = '08:00';
const CLOSING_TIME = '20:00';
const EMPTY_FORM = { space: '', date: '', startTime: '', endTime: '' };

// Today as yyyy-mm-dd in the visitor's own time zone
function todayString() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function currentTimeString() {
  return new Date().toTimeString().slice(0, 5);
}

// Returns an object with one message per field that has a problem
function validate(form) {
  const errors = {};
  const today = todayString();

  if (!form.space) errors.space = 'Choose a space.';

  if (!form.date) errors.date = 'Choose a date.';
  else if (form.date < today) errors.date = 'The date cannot be in the past.';

  if (!form.startTime) errors.startTime = 'Choose a start time.';
  else if (form.startTime < OPENING_TIME || form.startTime >= CLOSING_TIME)
    errors.startTime = `Spaces can be booked between ${OPENING_TIME} and ${CLOSING_TIME}.`;
  else if (form.date === today && form.startTime < currentTimeString())
    errors.startTime = 'That start time has already passed today.';

  if (!form.endTime) errors.endTime = 'Choose an end time.';
  else if (form.endTime > CLOSING_TIME) errors.endTime = `The library closes at ${CLOSING_TIME}.`;
  else if (form.startTime && form.endTime <= form.startTime)
    errors.endTime = 'The end time must be after the start time.';

  return errors;
}

export default function SpaceBookingPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [confirmation, setConfirmation] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setConfirmation(null);
      return;
    }
    const space = SPACES.find((item) => item.id === form.space);
    setConfirmation({
      spaceName: space.name,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
    });
    setForm(EMPTY_FORM);
  }

  return (
    <section className="form-card">
      <h1>Book a space</h1>
      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Space</span>
          <select name="space" value={form.space} onChange={handleChange} aria-invalid={Boolean(errors.space)}>
            <option value="">Choose a space…</option>
            {SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
          {errors.space && <small className="hint">{errors.space}</small>}
        </label>

        <label className="field">
          <span>Date</span>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            min={todayString()}
            aria-invalid={Boolean(errors.date)}
          />
          {errors.date && <small className="hint">{errors.date}</small>}
        </label>

        <label className="field">
          <span>Start time</span>
          <input
            type="time"
            name="startTime"
            value={form.startTime}
            onChange={handleChange}
            min={OPENING_TIME}
            max={CLOSING_TIME}
            step="900"
            aria-invalid={Boolean(errors.startTime)}
          />
          {errors.startTime && <small className="hint">{errors.startTime}</small>}
        </label>

        <label className="field">
          <span>End time</span>
          <input
            type="time"
            name="endTime"
            value={form.endTime}
            onChange={handleChange}
            min={OPENING_TIME}
            max={CLOSING_TIME}
            step="900"
            aria-invalid={Boolean(errors.endTime)}
          />
          {errors.endTime && <small className="hint">{errors.endTime}</small>}
        </label>

        <button type="submit" className="btn">
          Request booking
        </button>
      </form>

      {confirmation && (
        <div className="confirmation" role="status">
          <h2>Booking request recorded</h2>
          <p>
            {confirmation.spaceName} on{' '}
            {new Date(`${confirmation.date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'full' })},
            from {confirmation.startTime} to {confirmation.endTime}.
          </p>
          <p className="form-note">
            This form checks your request, but the library&apos;s booking service is not connected yet,
            so nothing was sent to the server.
          </p>
        </div>
      )}
    </section>
  );
}
