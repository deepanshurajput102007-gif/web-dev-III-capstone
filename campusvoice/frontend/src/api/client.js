const API_BASE = (
  import.meta.env.VITE_API_URL ||
  'https://web-dev-iii-capstone-78ko.onrender.com'
).replace(/\/$/, '') + '/api';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('campusvoice_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }
  return data;
}
