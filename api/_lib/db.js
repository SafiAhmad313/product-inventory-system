const { neon } = require('@neondatabase/serverless');

/**
 * Returns a parameterized Neon Postgres query function.
 */
function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  return neon(url);
}

module.exports = { getSql };
