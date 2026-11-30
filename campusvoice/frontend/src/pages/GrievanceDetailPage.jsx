import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

const STATUS_OPTIONS = ['Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];

export default function GrievanceDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [grievance, setGrievance] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [statusForm, setStatusForm] = useState({ status: 'In Progress', remark: '' });
  const [reassignForm, setReassignForm] = useState({ departmentId: '', officerId: '', remark: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    try {
      const data = await apiRequest(`/grievances/${id}`);
      setGrievance(data.grievance);
      setStatusForm((prev) => ({
        ...prev,
        status: data.grievance.status === 'Submitted' ? 'In Progress' : data.grievance.status,
      }));
      setReassignForm({
        departmentId: data.grievance.department?._id || '',
        officerId: data.grievance.assignedOfficer?._id || '',
        remark: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (user.role === 'admin') {
      Promise.all([apiRequest('/departments'), apiRequest('/auth/users?role=officer')])
        .then(([dData, uData]) => {
          setDepartments(dData.departments || []);
          setOfficers(uData.users || []);
        })
        .catch(() => {});
    }
  }, [user.role]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleLiveUpdate = (updated) => {
      if (updated && updated._id === id) {
        setGrievance(updated);
      }
    };
    socket.on('grievance:updated', handleLiveUpdate);
    return () => socket.off('grievance:updated', handleLiveUpdate);
  }, [socket, id]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(`/grievances/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(statusForm),
      });
      setGrievance(data.grievance);
      setStatusForm((prev) => ({ ...prev, remark: '' }));
      setMessage('Status updated and live notification sent to complainant.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReassign = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(`/grievances/${id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify(reassignForm),
      });
      setGrievance(data.grievance);
      setReassignForm((prev) => ({ ...prev, remark: '' }));
      setMessage('Grievance reassigned successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="card">Loading grievance details...</div>;
  }

  if (!grievance) {
    return (
      <div className="card">
        <div className="alert alert-error">{error || 'Grievance not found'}</div>
        <Link to="/grievances" className="btn btn-outline">
          ← Back to Grievances
        </Link>
      </div>
    );
  }

  const canManageStatus = user.role === 'officer' || user.role === 'admin';

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/grievances" style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--navy)' }}>
          ← Back to Grievances
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
            <span className="mono" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--navy)' }}>
              {grievance.ticketId}
            </span>
            <StatusBadge status={grievance.status} />
            <PriorityBadge priority={grievance.priority} />
          </div>
          <h1 className="page-title" style={{ fontSize: '1.65rem' }}>
            {grievance.title}
          </h1>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Grievance Details</h2>
            <p style={{ color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>
              {grievance.description}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '0.85rem',
                marginTop: '1.25rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border)',
                fontSize: '0.86rem',
              }}
            >
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  Category
                </div>
                <div style={{ fontWeight: 600 }}>{grievance.category}</div>
              </div>
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  Department
                </div>
                <div style={{ fontWeight: 600 }}>
                  {grievance.department ? grievance.department.name : 'Pending Routing'}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  Assigned Officer
                </div>
                <div style={{ fontWeight: 600 }}>
                  {grievance.assignedOfficer ? grievance.assignedOfficer.name : 'Unassigned'}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  Complainant
                </div>
                <div style={{ fontWeight: 600 }}>
                  {grievance.complainant?.name} ({grievance.complainant?.userType})
                </div>
              </div>
              {grievance.location && (
                <div>
                  <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                    Location
                  </div>
                  <div style={{ fontWeight: 600 }}>{grievance.location}</div>
                </div>
              )}
              <div>
                <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  Submitted On
                </div>
                <div style={{ fontWeight: 600 }}>
                  {new Date(grievance.createdAt).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Status History & Remarks</h2>
            <div className="timeline">
              {(grievance.statusHistory || [])
                .slice()
                .reverse()
                .map((entry, idx) => (
                  <div key={`${entry.status}-${idx}`} className="timeline-item">
                    <div className="timeline-dot" />
                    <div className="timeline-head">
                      <StatusBadge status={entry.status} />
                      <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                        {entry.updatedBy?.name || 'System'}
                      </span>
                      <span className="timeline-time">
                        {new Date(entry.updatedAt).toLocaleString()}
                      </span>
                    </div>
                    {entry.remark && <p className="timeline-remark">{entry.remark}</p>}
                  </div>
                ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {canManageStatus && (
            <div className="card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: '0.35rem' }}>Update Status & Remarks</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginBottom: '1rem' }}>
                Updating status triggers an instant live notification to the complainant.
              </p>

              <form onSubmit={handleStatusUpdate} className="form-grid">
                <div className="field">
                  <label htmlFor="status">New Status</label>
                  <select
                    id="status"
                    className="select"
                    value={statusForm.status}
                    onChange={(e) => setStatusForm((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="remark">Officer Remarks</label>
                  <textarea
                    id="remark"
                    className="textarea"
                    value={statusForm.remark}
                    onChange={(e) => setStatusForm((prev) => ({ ...prev, remark: e.target.value }))}
                    placeholder="Add action taken, inspection notes, or resolution details..."
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Updating...' : 'Save Status Update'}
                </button>
              </form>
            </div>
          )}

          {user.role === 'admin' && (
            <div className="card">
              <h2 style={{ fontSize: '1.15rem', marginBottom: '0.75rem' }}>Admin Reassignment</h2>
              <form onSubmit={handleReassign} className="form-grid">
                <div className="field">
                  <label htmlFor="departmentId">Department</label>
                  <select
                    id="departmentId"
                    className="select"
                    value={reassignForm.departmentId}
                    onChange={(e) =>
                      setReassignForm((prev) => ({ ...prev, departmentId: e.target.value }))
                    }
                  >
                    <option value="">Keep current</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="officerId">Department Officer</label>
                  <select
                    id="officerId"
                    className="select"
                    value={reassignForm.officerId}
                    onChange={(e) =>
                      setReassignForm((prev) => ({ ...prev, officerId: e.target.value }))
                    }
                  >
                    <option value="">Select officer...</option>
                    {officers.map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.name} {o.department ? `(${o.department.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="reassignRemark">Reassignment Note</label>
                  <input
                    id="reassignRemark"
                    className="input"
                    value={reassignForm.remark}
                    onChange={(e) =>
                      setReassignForm((prev) => ({ ...prev, remark: e.target.value }))
                    }
                    placeholder="Reason for reassigning"
                  />
                </div>

                <button type="submit" className="btn btn-navy" disabled={saving}>
                  Reassign Grievance
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
