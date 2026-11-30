import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: '',
    categories: '',
    officerId: '',
    slaHours: 48,
  });
  const [officerForm, setOfficerForm] = useState({
    name: '',
    email: '',
    password: '',
    campusId: '',
    departmentId: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [dData, uData] = await Promise.all([
        apiRequest('/departments'),
        apiRequest('/auth/users?role=officer'),
      ]);
      setDepartments(dData.departments || []);
      setOfficers(uData.users || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateDept = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiRequest('/departments', {
        method: 'POST',
        body: JSON.stringify(deptForm),
      });
      setDeptForm({ name: '', code: '', description: '', categories: '', officerId: '', slaHours: 48 });
      setMessage('Department created successfully.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiRequest('/auth/officers', {
        method: 'POST',
        body: JSON.stringify(officerForm),
      });
      setOfficerForm({ name: '', email: '', password: '', campusId: '', departmentId: '' });
      setMessage('Department Officer account created.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOfficerAssign = async (deptId, officerId) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/departments/${deptId}`, {
        method: 'PUT',
        body: JSON.stringify({ officerId }),
      });
      setMessage('Default department officer updated for auto-assignment.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Departments & Officer Routing</h1>
          <p className="page-subtitle">
            Configure grievance categories, SLA targets, and default officers for auto-assignment.
          </p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Active Departments</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Categories Handled</th>
                <th>SLA</th>
                <th>Auto-Assigned Officer</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{d.name}</div>
                    <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      {d.code}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {(d.categories || []).map((cat) => (
                        <span
                          key={cat}
                          className="badge"
                          style={{ background: 'var(--surface-muted)', color: 'var(--ink)' }}
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="mono">{d.slaHours}h</td>
                  <td>
                    <select
                      className="select"
                      value={d.officer?._id || ''}
                      onChange={(e) => handleOfficerAssign(d._id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {officers.map((o) => (
                        <option key={o._id} value={o._id}>
                          {o.name} ({o.email})
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Add New Department</h2>
          <form onSubmit={handleCreateDept} className="form-grid">
            <div className="form-row">
              <div className="field">
                <label>Department Name</label>
                <input
                  className="input"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Sports & Athletics"
                  required
                />
              </div>
              <div className="field">
                <label>Code</label>
                <input
                  className="input"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="SPRT"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>Categories (comma-separated)</label>
              <input
                className="input"
                value={deptForm.categories}
                onChange={(e) => setDeptForm((p) => ({ ...p, categories: e.target.value }))}
                placeholder="Sports Complex, Gym Equipment"
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label>Default Officer</label>
                <select
                  className="select"
                  value={deptForm.officerId}
                  onChange={(e) => setDeptForm((p) => ({ ...p, officerId: e.target.value }))}
                >
                  <option value="">Select officer...</option>
                  {officers.map((o) => (
                    <option key={o._id} value={o._id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Target SLA (Hours)</label>
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={deptForm.slaHours}
                  onChange={(e) => setDeptForm((p) => ({ ...p, slaHours: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label>Description</label>
              <input
                className="input"
                value={deptForm.description}
                onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Scope of grievances handled"
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Create Department
            </button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Create Department Officer</h2>
          <form onSubmit={handleCreateOfficer} className="form-grid">
            <div className="field">
              <label>Officer Full Name</label>
              <input
                className="input"
                value={officerForm.name}
                onChange={(e) => setOfficerForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Meera Rao"
                required
              />
            </div>

            <div className="field">
              <label>Official Email</label>
              <input
                type="email"
                className="input"
                value={officerForm.email}
                onChange={(e) => setOfficerForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="officer.sports@campusvoice.edu"
                required
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label>Staff ID</label>
                <input
                  className="input"
                  value={officerForm.campusId}
                  onChange={(e) => setOfficerForm((p) => ({ ...p, campusId: e.target.value }))}
                  placeholder="OFF-105"
                />
              </div>
              <div className="field">
                <label>Department</label>
                <select
                  className="select"
                  value={officerForm.departmentId}
                  onChange={(e) => setOfficerForm((p) => ({ ...p, departmentId: e.target.value }))}
                >
                  <option value="">Assign later</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label>Temporary Password</label>
              <input
                type="password"
                minLength={6}
                className="input"
                value={officerForm.password}
                onChange={(e) => setOfficerForm((p) => ({ ...p, password: e.target.value }))}
                required
              />
            </div>

            <button type="submit" className="btn btn-navy">
              Create Officer Account
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
