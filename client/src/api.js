const BASE = '/api';

async function json(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export function searchAssets({ q = '', tag = '', signal } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (tag) params.set('tag', tag);
  return fetch(`${BASE}/assets?${params}`, { signal }).then(json);
}

export function fetchTags() {
  return fetch(`${BASE}/assets/tags`).then(json);
}

export function uploadAssets({ files, title, tags }) {
  const form = new FormData();
  for (const file of files) form.append('files', file);
  if (title) form.append('title', title);
  if (tags) form.append('tags', tags);
  return fetch(`${BASE}/assets`, { method: 'POST', body: form }).then(json);
}

export function deleteAsset(id) {
  return fetch(`${BASE}/assets/${id}`, { method: 'DELETE' }).then(json);
}

export const downloadUrl = (id) => `${BASE}/assets/${id}/download`;
