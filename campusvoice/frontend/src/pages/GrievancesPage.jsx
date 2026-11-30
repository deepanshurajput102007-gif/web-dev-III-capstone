import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

const STATUSES = ['All', 'Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Urgent'];

export default function GrievancesPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [grievances, setGrievances] = useState([]);
  const [filters, setFilters] = useState({
    status: 'All',
    priority: 'All',
    search: '',
  });
  const [loading, setLoading] = useState(true);

  const fetchGrievances = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status !== 'All') params.set('status', filters.status);
      if (filters.priority !== 'All') params.set('priority', filters.priority);
      if (filters.search.trim()) params.set('search', filters.search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/grievances${query}`);
      setGrievances(data.grievances || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchGrievances();
  }, [fetchGrievances]);

  useEffect(() => {
    if (!socket) return undefined;
    const onLiveChange = () => fetchGrievances();
    socket.on('grievance:updated', onLiveChange);
    socket.on('grievance:created', onLiveChange);
    return () => {
      socket.off('grievance:updated', onLiveChange);
      socket.off('grievance:created', onLiveChange);
    };
  }, [socket, fetchGrievances]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user.role === 'complainant' ? 'My Grievances' : 'Grievance Queue'}
          </h1>
          <p className="page-subtitle">
            {user.role === 'complainant'
              ? 'All complaints submitted by you with real-time status tracking.'
              : user.role === 'officer'
              ? 'Grievances assigned to you and your department.'
              : 'All grievances across campus departments.'}
          </p>
        </div>

        {(user.role === 'complainant' || user.role === 'admin') && (
          <Link to="/submit" className="btn btn-primary">
            + Submit Grievance
          </Link>
        )}
      </div>

      <div className="card">
        <div className="filter-bar">
          <input
            type="search"
            className="input"
            placeholder="Search ticket ID, title, or category..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          />
          <select
            className="select"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.priority}
            onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                Priority: {p}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'var(--ink-muted)' }}>Loading grievances...</p>
        ) : grievances.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)' }}>No grievances match your current filters.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Grievance</th>
                  <th>Department & Officer</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {grievances.map((g) => (
                  <tr key={g._id}>
                    <td className="mono" style={{ fontSize: '0.82rem' }}>
                      <Link to={`/grievances/${g._id}`} style={{ color: 'var(--navy)', fontWeight: 600 }}>
                        {g.ticketId}
                      </Link>
                    </td>
                    <td>
                      <Link to={`/grievances/${g._id}`} style={{ fontWeight: 600 }}>
                        {g.title}
                      </Link>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        {g.category} • By {g.complainant?.name}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.86rem', fontWeight: 500 }}>
                        {g.department ? g.department.name : 'Unassigned'}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        {g.assignedOfficer ? `Officer: ${g.assignedOfficer.name}` : 'No officer assigned'}
                      </div>
                    </td>
                    <td>
                      <PriorityBadge priority={g.priority} />
                    </td>
                    <td>
                      <StatusBadge status={g.status} />
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {new Date(g.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
