import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const { socket, unreadCount, notifications } = useSocket();
  const [grievances, setGrievances] = useState([]);
  const [reportOverview, setReportOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const requests = [apiRequest('/grievances')];
      if (user.role === 'admin' || user.role === 'officer') {
        requests.push(apiRequest('/reports/analytics'));
      }
      const [gData, rData] = await Promise.all(requests);
      setGrievances(gData.grievances || []);
      if (rData) setReportOverview(rData.overview);
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleRefresh = () => loadDashboard();
    socket.on('grievance:updated', handleRefresh);
    socket.on('grievance:created', handleRefresh);
    return () => {
      socket.off('grievance:updated', handleRefresh);
      socket.off('grievance:created', handleRefresh);
    };
  }, [socket, loadDashboard]);

  const pendingStatuses = ['Submitted', 'Assigned', 'In Progress'];
  const totalCount = grievances.length;
  const pendingCount = grievances.filter((g) => pendingStatuses.includes(g.status)).length;
  const resolvedCount = grievances.filter((g) => ['Resolved', 'Closed'].includes(g.status)).length;
  const urgentPending = grievances.filter(
    (g) => g.priority === 'Urgent' && pendingStatuses.includes(g.status)
  ).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user.name}</h1>
          <p className="page-subtitle">
            {user.role === 'complainant' &&
              'Track your campus grievances and receive live department status updates.'}
            {user.role === 'officer' &&
              `Department Officer Workspace${user.department ? ` — ${user.department.name}` : ''}`}
            {user.role === 'admin' &&
              'Campus-wide grievance oversight, department routing, and SLA analytics.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {(user.role === 'complainant' || user.role === 'admin') && (
            <Link to="/submit" className="btn btn-primary">
              + Submit Grievance
            </Link>
          )}
          {(user.role === 'officer' || user.role === 'admin') && (
            <Link to="/reports" className="btn btn-navy">
              View Aggregation Reports
            </Link>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">
            {user.role === 'complainant' ? 'My Grievances' : 'Total in Scope'}
          </span>
          <span className="stat-value">{loading ? '—' : totalCount}</span>
          <span className="stat-hint">All submitted tickets</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Pending Action</span>
          <span className="stat-value" style={{ color: 'var(--accent)' }}>
            {loading ? '—' : pendingCount}
          </span>
          <span className="stat-hint">{urgentPending} urgent pending</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Resolved / Closed</span>
          <span className="stat-value" style={{ color: '#166534' }}>
            {loading ? '—' : resolvedCount}
          </span>
          <span className="stat-hint">Completed resolutions</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">
            {reportOverview ? 'Avg Resolution Time' : 'Unread Alerts'}
          </span>
          <span className="stat-value">
            {reportOverview ? `${reportOverview.avgResolutionHours}h` : unreadCount}
          </span>
          <span className="stat-hint">
            {reportOverview ? 'Calculated via MongoDB aggregation' : 'Live Socket.IO notifications'}
          </span>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem' }}>Recent Grievances</h2>
            <Link to="/grievances" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--navy)' }}>
              View all →
            </Link>
          </div>

          {loading ? (
            <p style={{ color: 'var(--ink-muted)' }}>Loading grievances...</p>
          ) : grievances.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>No grievances found yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Subject</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {grievances.slice(0, 6).map((g) => (
                    <tr key={g._id}>
                      <td className="mono" style={{ fontSize: '0.8rem' }}>
                        <Link to={`/grievances/${g._id}`} style={{ color: 'var(--navy)', fontWeight: 600 }}>
                          {g.ticketId}
                        </Link>
                      </td>
                      <td>
                        <Link to={`/grievances/${g._id}`} style={{ fontWeight: 600 }}>
                          {g.title}
                        </Link>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {g.category} {g.department ? `• ${g.department.name}` : ''}
                        </div>
                      </td>
                      <td>
                        <PriorityBadge priority={g.priority} />
                      </td>
                      <td>
                        <StatusBadge status={g.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem' }}>Recent Notifications</h2>
            <Link to="/notifications" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--navy)' }}>
              Notification center →
            </Link>
          </div>

          {notifications.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              No live notifications yet. Updates appear here automatically.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {notifications.slice(0, 5).map((n) => (
                <Link
                  key={n._id}
                  to={n.grievance ? `/grievances/${n.grievance}` : '/notifications'}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: n.isRead ? 'var(--bg)' : 'var(--accent-soft)',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{n.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                    {n.message}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
