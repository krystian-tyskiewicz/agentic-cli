const baseUrl = () => process.env.GYM_API_URL || 'http://localhost:3000';

// Calls the API with the user's token (GYM_TOKEN) and returns { ok, status, data }.
export async function call(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.GYM_TOKEN) headers.Authorization = `Bearer ${process.env.GYM_TOKEN}`;
  try {
    const res = await fetch(baseUrl() + path, { method, headers, body: body && JSON.stringify(body) });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, status: 0, data: { error: `Cannot reach API at ${baseUrl()}` } };
  }
}

// The member id is stored in the JWT payload ("sub"), so no extra request is needed.
export const memberIdFromToken = () => {
  try {
    return JSON.parse(Buffer.from(process.env.GYM_TOKEN.split('.')[1], 'base64url')).sub;
  } catch {
    return undefined;
  }
};
