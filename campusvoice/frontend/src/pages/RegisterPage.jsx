import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    userType: 'student',
    campusId: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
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
            <span className="brand-sub">Complainant Registration</span>
          </div>
        </div>

        <h1 style={{ fontSize: '1.55rem', marginBottom: '0.35rem' }}>Create an account</h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginBottom: '1.35rem' }}>
          Register as a student, staff, or faculty member to submit and track grievances.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              className="input"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g., Ananya Gupta"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="email">Campus Email</label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              value={form.email}
              onChange={handleChange}
              placeholder="ananya@campusvoice.edu"
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="userType">Affiliation</label>
              <select
                id="userType"
                name="userType"
                className="select"
                value={form.userType}
                onChange={handleChange}
              >
                <option value="student">Student</option>
                <option value="staff">Staff</option>
                <option value="faculty">Faculty</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="campusId">Roll / Staff ID</label>
              <input
                id="campusId"
                name="campusId"
                className="input"
                value={form.campusId}
                onChange={handleChange}
                placeholder="e.g., 2501730434"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="password">Password (min 6 chars)</label>
            <input
              id="password"
              name="password"
              type="password"
              minLength={6}
              className="input"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--navy)', fontWeight: 600 }}>
            Sign in instead
          </Link>
        </div>
      </div>
    </div>
  );
}
