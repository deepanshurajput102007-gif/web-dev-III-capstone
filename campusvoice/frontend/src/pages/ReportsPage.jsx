import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/reports/analytics');
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  if (loading) return <div className="card">Running aggregation reports...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!report) return null;

  const {
    overview,
    byStatus,
    pendingByDepartment,
    pendingByPriority,
    pendingByCategory,
    resolutionByDepartment,
    resolutionByCategory,
  } = report;

  const maxDeptTotal = Math.max(...pendingByDepartment.map((d) => d.totalCount), 1);
  const maxPriority = Math.max(...pendingByPriority.map((p) => p.count), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Aggregation Reports & SLA Analytics</h1>
          <p className="page-subtitle">
            Live resolution-time and pending-count metrics computed with MongoDB Aggregation Pipelines.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={loadReport}>
          Refresh Aggregation
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Grievances</span>
          <span className="stat-value">{overview.totalGrievances}</span>
          <span className="stat-hint">Across scope</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending Grievances</span>
          <span className="stat-value" style={{ color: 'var(--accent)' }}>
            {overview.pendingCount}
          </span>
          <span className="stat-hint">Submitted, Assigned, In Progress</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Avg Resolution Time</span>
          <span className="stat-value">{overview.avgResolutionHours}h</span>
          <span className="stat-hint">
            Min {overview.minResolutionHours}h / Max {overview.maxResolutionHours}h
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Resolved Tickets</span>
          <span className="stat-value" style={{ color: '#166534' }}>
            {overview.resolvedCount}
          </span>
          <span className="stat-hint">{overview.rejectedCount} rejected</span>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
            Pending & Total Volume by Department
          </h2>
          {pendingByDepartment.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>No department data available.</p>
          ) : (
            pendingByDepartment.map((d) => (
              <div key={d.departmentName} className="bar-row">
                <div className="bar-label">
                  <span>
                    {d.departmentName} <span className="mono">({d.departmentCode})</span>
                  </span>
                  <span>
                    <strong>{d.pendingCount}</strong> pending / {d.totalCount} total
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill accent"
                    style={{ width: `${Math.round((d.pendingCount / maxDeptTotal) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
            Pending Count by Priority & Status
          </h2>
          {pendingByPriority.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>Zero pending grievances!</p>
          ) : (
            pendingByPriority.map((p) => (
              <div key={p.priority} className="bar-row">
                <div className="bar-label">
                  <span>{p.priority} Priority</span>
                  <span>{p.count} pending</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((p.count / maxPriority) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}

          <div
            style={{
              marginTop: '1.2rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              gap: '0.6rem',
              flexWrap: 'wrap',
            }}
          >
            {byStatus.map((s) => (
              <div
                key={s.status}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  fontSize: '0.82rem',
                }}
              >
                <strong>{s.status}:</strong> {s.count}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
          Department Resolution-Time & SLA Report
        </h2>
        {resolutionByDepartment.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)' }}>No resolved grievances recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Resolved</th>
                  <th>Avg Time</th>
                  <th>Min / Max Time</th>
                  <th>Target SLA</th>
                  <th>SLA Compliance</th>
                </tr>
              </thead>
              <tbody>
                {resolutionByDepartment.map((row) => (
                  <tr key={row.departmentName}>
                    <td>
                      <strong>{row.departmentName}</strong>{' '}
                      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                        ({row.departmentCode})
                      </span>
                    </td>
                    <td>{row.resolvedCount}</td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {row.avgResolutionHours} hrs
                    </td>
                    <td className="mono" style={{ fontSize: '0.82rem' }}>
                      {row.minResolutionHours}h / {row.maxResolutionHours}h
                    </td>
                    <td className="mono">{row.slaHours}h</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: row.slaComplianceRate >= 75 ? '#dcfce7' : '#fef3c7',
                          color: row.slaComplianceRate >= 75 ? '#166534' : '#92400e',
                        }}
                      >
                        {row.slaComplianceRate}% ({row.withinSlaCount}/{row.resolvedCount})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Pending Breakdown by Category</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Pending</th>
                  <th>Resolved</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {pendingByCategory.map((c) => (
                  <tr key={c.category}>
                    <td style={{ fontWeight: 600 }}>{c.category}</td>
                    <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{c.pendingCount}</td>
                    <td style={{ color: '#166534' }}>{c.resolvedCount}</td>
                    <td>{c.totalCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
            Resolution Time by Category
          </h2>
          {resolutionByCategory.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>No resolved categories yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Resolved</th>
                    <th>Avg Resolution</th>
                  </tr>
                </thead>
                <tbody>
                  {resolutionByCategory.map((c) => (
                    <tr key={c.category}>
                      <td style={{ fontWeight: 600 }}>{c.category}</td>
                      <td>{c.resolvedCount}</td>
                      <td className="mono">{c.avgResolutionHours} hrs</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
