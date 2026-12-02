/**
 * Shared Google ID token verifier for both Vercel Serverless Functions (`api/auth/google.js`)
 * and local Vite dev/preview middleware (`vite.config.ts`).
 *
 * Accepts ANY valid, verified Google account whose ID token was issued for this app's
 * configured Google OAuth Web Client ID.
 */

const VALID_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function verifyGoogleIdToken(credential, expectedClientId) {
  if (!credential || typeof credential !== 'string') {
    return { ok: false, status: 400, error: 'Missing Google ID token credential.' };
  }

  let response;
  try {
    const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
    response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Unable to reach Google authentication servers. Please try again.',
    };
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return { ok: false, status: 502, error: 'Invalid response from Google token verification.' };
  }

  if (!response.ok || data.error || !data.sub || !data.email) {
    return {
      ok: false,
      status: 401,
      error: data.error_description || 'Invalid or expired Google sign-in token.',
    };
  }

  if (!VALID_ISSUERS.has(data.iss)) {
    return { ok: false, status: 401, error: 'Untrusted token issuer.' };
  }

  if (expectedClientId && data.aud !== expectedClientId) {
    return {
      ok: false,
      status: 401,
      error: 'Google Client ID mismatch. Verify your VITE_GOOGLE_CLIENT_ID configuration.',
    };
  }

  const emailVerified = data.email_verified === true || data.email_verified === 'true';
  if (!emailVerified) {
    return { ok: false, status: 403, error: 'Please use a verified Google account.' };
  }

  const expSeconds = Number(data.exp);
  if (Number.isFinite(expSeconds) && expSeconds * 1000 <= Date.now()) {
    return { ok: false, status: 401, error: 'Google sign-in session has expired. Please sign in again.' };
  }

  return {
    ok: true,
    status: 200,
    user: {
      sub: String(data.sub),
      email: String(data.email),
      name: String(data.name || data.email.split('@')[0]),
      givenName: data.given_name ? String(data.given_name) : undefined,
      picture: data.picture ? String(data.picture) : undefined,
      exp: Number.isFinite(expSeconds) ? expSeconds * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000,
    },
  };
}

export async function handleGoogleAuthHttp(req, res, envOverride = {}) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const expectedClientId =
    envOverride.GOOGLE_CLIENT_ID ||
    envOverride.VITE_GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    process.env.VITE_GOOGLE_CLIENT_ID ||
    '';

  const result = await verifyGoogleIdToken(body?.credential, expectedClientId);
  if (!result.ok) {
    sendJson(res, result.status, { error: result.error });
    return;
  }

  sendJson(res, 200, { user: result.user });
}
