const { buildClearCookie } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  res.setHeader('Set-Cookie', buildClearCookie(req));
  return res.status(200).json({ message: 'Logged out successfully.' });
};
