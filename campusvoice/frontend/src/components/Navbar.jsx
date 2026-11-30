import { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { connected, notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!user) return null;

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }
    setNotifOpen(false);
    if (notif.grievance) {
      navigate(`/grievances/${notif.grievance}`);
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <div className="brand-mark">CV</div>
          <div className="brand-text">
            <span className="brand-title">CampusVoice</span>
            <span className="brand-sub">Grievance Management</span>
          </div>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Dashboard
          </NavLink>
          <NavLink
            to="/grievances"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Grievances
          </NavLink>
          {(user.role === 'complainant' || user.role === 'admin') && (
            <NavLink
              to="/submit"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Submit Grievance
            </NavLink>
          )}
          {(user.role === 'officer' || user.role === 'admin') && (
            <NavLink
              to="/reports"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Reports
            </NavLink>
          )}
          {user.role === 'admin' && (
            <NavLink
              to="/departments"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Departments
            </NavLink>
          )}
        </nav>

        <div className="nav-actions" ref={dropdownRef}>
          <span
            className={`socket-dot ${connected ? '' : 'offline'}`}
            title={connected ? 'Live notifications connected' : 'Live notifications offline'}
          />

          <button
            type="button"
            className="bell-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <span>Live Notifications ({unreadCount})</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={markAllAsRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div style={{ padding: '1.2rem', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                    No notifications yet.
                  </div>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div
                      key={n._id}
                      className={`notif-item ${n.isRead ? '' : 'unread'}`}
                      onClick={() => handleNotificationClick(n)}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{n.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                        {n.message}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: '0.3rem' }}>
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div style={{ padding: '0.6rem 1rem', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--navy)' }}
                >
                  View all notifications →
                </Link>
              </div>
            </div>
          )}

          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role}</span>
            </div>
          </div>

          <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
