import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function SubmitGrievancePage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category: '',
    priority: 'Medium',
    location: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/departments/categories')
      .then((data) => {
        const list = data.categories || [];
        setCategories(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, category: list[0].category }));
        }
      })
      .catch(() => {});
  }, []);

  const selectedRoute = categories.find((c) => c.category === form.category);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/grievances', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      navigate(`/grievances/${data.grievance._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '780px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Submit a Grievance</h1>
          <p className="page-subtitle">
            Your complaint is automatically routed to the responsible department officer.
          </p>
        </div>
      </div>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="title">Subject / Title</label>
            <input
              id="title"
              name="title"
              className="input"
              value={form.title}
              onChange={handleChange}
              placeholder="Brief summary of the issue"
              maxLength={160}
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                className="select"
                value={form.category}
                onChange={handleChange}
                required
              >
                {categories.length === 0 ? (
                  <option value="General">General</option>
                ) : (
                  categories.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({c.departmentCode})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="field">
              <label htmlFor="priority">Priority Level</label>
              <select
                id="priority"
                name="priority"
                className="select"
                value={form.priority}
                onChange={handleChange}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedRoute && (
            <div className="alert alert-info" style={{ marginBottom: 0 }}>
              <strong>Auto-Assignment Preview:</strong> Selecting{' '}
              <strong>{selectedRoute.category}</strong> routes this ticket to{' '}
              <strong>{selectedRoute.departmentName}</strong> — Officer:{' '}
              <strong>{selectedRoute.officerName}</strong> (Target SLA: {selectedRoute.slaHours}h).
            </div>
          )}

          <div className="field">
            <label htmlFor="location">Campus Location (Optional)</label>
            <input
              id="location"
              name="location"
              className="input"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g., Block B Room 204, Girls Hostel 1, Central Library"
            />
          </div>

          <div className="field">
            <label htmlFor="description">Detailed Description</label>
            <textarea
              id="description"
              name="description"
              className="textarea"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe what happened, when it started, and any helpful details..."
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate(-1)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting & Routing...' : 'Submit Grievance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
