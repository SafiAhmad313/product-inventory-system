const bcrypt = require('bcryptjs');
const { getSql } = require('../_lib/db');
const { signSession, buildSessionCookie } = require('../_lib/auth');
const { cleanString } = require('../_lib/validate');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const username = cleanString(body.username).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT id, username, password_hash, full_name, role
      FROM users
      WHERE LOWER(username) = ${username}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const user = rows[0];
    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = signSession(user);
    res.setHeader('Set-Cookie', buildSessionCookie(token, req));
    return res.status(200).json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
};
