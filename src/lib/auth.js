import axios from 'axios';

export const AUTH_INTROSPECT_URL = process.env.AUTH_INTROSPECT_URL || 'http://localhost:3001/auth/introspect';

export async function introspectToken(token) {
  try {
    const response = await axios.post(
      AUTH_INTROSPECT_URL,
      { token }
    );
    const data = response.data || {};
    console.log('Introspect response:', JSON.stringify(data, null, 2));
    if (data.active === false) return null;

    const payload = data.payload || {};
    const sub = typeof payload.sub === 'string' ? payload.sub : null;
    if (!sub) return null;

    const name =
      (typeof payload.name === 'string' && payload.name) ||
      (typeof payload.username === 'string' && payload.username) ||
      null;

    return {
      sub,
      name,
      raw: data,
    };
  } catch (_err) {
    console.error('Error introspecting token:', _err);
    return null;
  }
}


