export function StatusBadge({ status }) {
  const normalized = (status || 'Submitted').replace(/\s+/g, '');
  return <span className={`badge status-${normalized}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const normalized = priority || 'Medium';
  return <span className={`badge priority-${normalized}`}>{priority}</span>;
}
