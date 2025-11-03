import CONFIG from '../config';

const ENDPOINTS = {
  LIST: `${CONFIG.BASE_URL}/stories?location=1`,
  ADD: `${CONFIG.BASE_URL}/stories`,
};

export async function getData() {
  const token = (typeof localStorage !== 'undefined' && localStorage.getItem('story_token')) || '';
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
  try {
    const fetchResponse = await fetch(ENDPOINTS.LIST, { headers });
    if (!fetchResponse.ok) {
      // try to read error body (may be JSON)
      let body = '';
      try {
        const j = await fetchResponse.json();
        body = j?.message || JSON.stringify(j);
      } catch (err) {
        body = fetchResponse.statusText || '';
      }
      throw new Error(`Request failed: ${fetchResponse.status} ${fetchResponse.statusText} ${body}`);
    }
    const payload = await fetchResponse.json();
    return (payload?.listStory || []).map((s) => {
      const latNum = Number(s.lat);
      const lonNum = Number(s.lon);
      return {
        id: s.id,
        name: s.name,
        description: s.description,
        city: s.city || '',
        imageUrl: s.photoUrl || '/images/logo.png',
        lat: Number.isFinite(latNum) ? latNum : undefined,
        lng: Number.isFinite(lonNum) ? lonNum : undefined,
      };
    });
  } catch (err) {
    // rethrow with more context
    console.error('getData error:', err);
    throw err;
  }
}

export async function addData({ name, description, photoFile, lat, lng, token }) {
  const form = new FormData();
  form.append('description', description);
  if (photoFile) form.append('photo', photoFile, photoFile.name);
  if (typeof lat === 'number') form.append('lat', String(lat));
  if (typeof lng === 'number') form.append('lon', String(lng));

  // If token provided, use Story API; otherwise, send to httpbin public echo.
  if (token) {
    const resp = await fetch(ENDPOINTS.ADD, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.message || 'Gagal menambah data');
    return data;
  }

  const resp = await fetch('https://httpbin.org/post', {
    method: 'POST',
    body: form,
  });
  if (!resp.ok) throw new Error('Gagal mengirim (open endpoint)');
  return await resp.json();
}

export async function register({ name, email, password }) {
  const resp = await fetch(`${CONFIG.BASE_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.message || 'Registrasi gagal');
  return data;
}

export async function login({ email, password }) {
  const resp = await fetch(`${CONFIG.BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.message || 'Login gagal');
  const token = data?.loginResult?.token;
  // Persist user name (if provided by API) for UI use without changing return type
  try {
    const name = data?.loginResult?.name;
    if (name && typeof localStorage !== 'undefined') {
      localStorage.setItem('user_name', String(name));
    }
  } catch (_) {}
  if (!token) throw new Error('Token tidak ditemukan');
  return token;
}
