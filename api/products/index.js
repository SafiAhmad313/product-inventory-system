const { getSql } = require('../_lib/db');
const { requireAuth } = require('../_lib/auth');
const { validateProductPayload } = require('../_lib/validate');

module.exports = async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  const sql = getSql();

  if (req.method === 'GET') {
    try {
      const products = await sql`
        SELECT
          id,
          sku,
          name,
          category,
          brand,
          supplier,
          unit_price::float8 AS unit_price,
          cost_price::float8 AS cost_price,
          quantity,
          reorder_level,
          status,
          image_data,
          created_at,
          updated_at
        FROM products
        ORDER BY id DESC
      `;

      return res.status(200).json({ products });
    } catch (err) {
      console.error('GET /api/products error:', err);
      return res.status(500).json({ error: 'Failed to load products.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const validation = validateProductPayload(body, { requireImage: true });
      if (!validation.valid) {
        return res.status(400).json({ error: validation.errors[0], errors: validation.errors });
      }

      const d = validation.data;
      const inserted = await sql`
        INSERT INTO products (
          sku, name, category, brand, supplier,
          unit_price, cost_price, quantity, reorder_level, status, image_data
        )
        VALUES (
          ${d.sku}, ${d.name}, ${d.category}, ${d.brand}, ${d.supplier},
          ${d.unit_price}, ${d.cost_price}, ${d.quantity}, ${d.reorder_level}, ${d.status}, ${d.image_data}
        )
        RETURNING
          id, sku, name, category, brand, supplier,
          unit_price::float8 AS unit_price,
          cost_price::float8 AS cost_price,
          quantity, reorder_level, status, image_data, created_at, updated_at
      `;

      return res.status(201).json({ product: inserted[0] });
    } catch (err) {
      if (err && err.code === '23505') {
        return res.status(409).json({ error: 'A product with this SKU already exists.' });
      }
      console.error('POST /api/products error:', err);
      return res.status(500).json({ error: 'Failed to create product.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
};
