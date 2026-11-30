import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { StatusBadge } from '../components/StatusBadge';

export default function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, connected } = useSocket();
  const navigate = useNavigate();

  const openNotification = async (n) => {
    if (!n.isRead) {
      await markAsRead(n._id);
    }
    if (n.grievance) {
      navigate(`/grievances/${n.grievance}`);
    }
  };

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Notification Center</h1>
          <p className="page-subtitle">
            Real-time Socket.IO status:{' '}
            <strong>{connected ? 'Connected' : 'Reconnecting...'}</strong> • {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline" onClick={markAllAsRead}>
            Mark all as read
          </button>
        )}
      </div>

      <div className="card">
        {notifications.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)' }}>No notifications received yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => openNotification(n)}
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  background: n.isRead ? 'var(--bg)' : 'var(--accent-soft)',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.96rem' }}>{n.title}</strong>
                    {n.statusChangedTo && <StatusBadge status={n.statusChangedTo} />}
                    {!n.isRead && (
                      <span
                        className="badge"
                        style={{ background: 'var(--accent)', color: '#fff' }}
                      >
                        New
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.3rem' }}>
                    {n.message}
                  </p>
                  <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
                {n.ticketId && (
                  <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--navy)' }}>
                    {n.ticketId}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
