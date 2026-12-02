import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'token';

// The API reports problems as one message or as a list of messages
function errorText(body, fallback) {
  const message = body?.message;
  return Array.isArray(message) ? message.join('. ') : message || fallback;
}

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useReadingList();

  // ProtectedRoute sends visitors here with the page they wanted in location.state
  const redirectTo = location.state?.from?.pathname ?? '/';

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const body = await response.json().catch(() => null);

      if (response.status === 429) {
        setError('Too many login attempts. Please wait a minute and try again.');
        return;
      }
      if (!response.ok || !body?.access_token) {
        setError(errorText(body, 'Login failed. Please try again.'));
        return;
      }

      localStorage.setItem(TOKEN_KEY, body.access_token);
      signIn(); // merges the guest's reading list into this account's list
      navigate(redirectTo, { replace: true });
    } catch {
      setError('Could not reach the library server. Check that the API is running.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card">
      <h1>Log in</h1>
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
          <span>Password</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="form-note">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}
