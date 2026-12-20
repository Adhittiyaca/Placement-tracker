const BASE = `${import.meta.env.VITE_API_URL || ''}/api/applications`;;

async function request(url, options) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.details?.join(', ') || data.error || 'Request failed');
  return data;
}

export const api = {
  list: (status, q, sort) => request(`${BASE}?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...(sort && { sort }) })}`),
  stats: () => request(`${BASE}/stats`),
  create: (body) => request(BASE, { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
};
