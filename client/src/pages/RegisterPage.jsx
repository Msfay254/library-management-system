import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'token';

// The API reports problems as one message or as a list of messages
function errorText(body, fallback) {
  const message = body?.message;
  return Array.isArray(message) ? message.join('. ') : message || fallback;
}

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { signIn } = useReadingList();

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('The password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const body = await response.json().catch(() => null);

      if (!response.ok) {
        setError(errorText(body, 'Registration failed. Please try again.'));
        return;
      }

      if (body?.access_token) {
        // The API signs new users in straight away
        localStorage.setItem(TOKEN_KEY, body.access_token);
        signIn();
        navigate('/', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch {
      setError('Could not reach the library server. Check that the API is running.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card">
      <h1>Create an account</h1>
      <form onSubmit={handleSubmit}>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </label>
        <label className="field">
          <span>Password (8 to 72 characters)</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register'}
        </button>
      </form>
      <p className="form-note">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}
