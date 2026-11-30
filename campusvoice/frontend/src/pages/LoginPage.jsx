import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@campusvoice.edu', password: 'password123' },
  { label: 'IT Officer', email: 'officer.it@campusvoice.edu', password: 'password123' },
  { label: 'Admin', email: 'admin@campusvoice.edu', password: 'password123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (acct) => {
    setEmail(acct.email);
    setPassword(acct.password);
    setError('');
    setSubmitting(true);
    try {
      await login(acct.email, acct.password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand" style={{ marginBottom: '1.25rem' }}>
          <div className="brand-mark">CV</div>
          <div className="brand-text">
            <span className="brand-title">CampusVoice</span>
            <span className="brand-sub">Grievance Management System</span>
          </div>
        </div>

        <h1 style={{ fontSize: '1.6rem', marginBottom: '0.35rem' }}>Sign in to portal</h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginBottom: '1.4rem' }}>
          Submit grievances, track department updates, and receive live notifications.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="email">Campus Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@campusvoice.edu"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          New student or staff member?{' '}
          <Link to="/register" style={{ color: 'var(--navy)', fontWeight: 600 }}>
            Create complainant account
          </Link>
        </div>

        <div className="demo-box">
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Quick Demo Sign-In (Seeded Roles)
          </div>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => quickLogin(acct)}
                disabled={submitting}
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
