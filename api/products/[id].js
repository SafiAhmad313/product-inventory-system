const { getSql } = require('../_lib/db');
const { requireAuth } = require('../_lib/auth');
const { validateProductPayload } = require('../_lib/validate');

function parseId(rawId) {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

module.exports = async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  const id = parseId(req.query && req.query.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }

  const sql = getSql();

  if (req.method === 'GET') {
    try {
      const rows = await sql`
        SELECT
          id, sku, name, category, brand, supplier,
          unit_price::float8 AS unit_price,
          cost_price::float8 AS cost_price,
          quantity, reorder_level, status, image_data, created_at, updated_at
        FROM products
        WHERE id = ${id}
        LIMIT 1
      `;
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      return res.status(200).json({ product: rows[0] });
    } catch (err) {
      console.error('GET /api/products/[id] error:', err);
      return res.status(500).json({ error: 'Failed to load product.' });
    }
  }

  if (req.method === 'PUT') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const validation = validateProductPayload(body, { requireImage: false });
      if (!validation.valid) {
        return res.status(400).json({ error: validation.errors[0], errors: validation.errors });
      }

      const d = validation.data;
      const updated = d.image_data
        ? await sql`
            UPDATE products
            SET
              sku = ${d.sku},
              name = ${d.name},
              category = ${d.category},
              brand = ${d.brand},
              supplier = ${d.supplier},
              unit_price = ${d.unit_price},
              cost_price = ${d.cost_price},
              quantity = ${d.quantity},
              reorder_level = ${d.reorder_level},
              status = ${d.status},
              image_data = ${d.image_data},
              updated_at = NOW()
            WHERE id = ${id}
            RETURNING
              id, sku, name, category, brand, supplier,
              unit_price::float8 AS unit_price,
              cost_price::float8 AS cost_price,
              quantity, reorder_level, status, image_data, created_at, updated_at
          `
        : await sql`
            UPDATE products
            SET
              sku = ${d.sku},
              name = ${d.name},
              category = ${d.category},
              brand = ${d.brand},
              supplier = ${d.supplier},
              unit_price = ${d.unit_price},
              cost_price = ${d.cost_price},
              quantity = ${d.quantity},
              reorder_level = ${d.reorder_level},
              status = ${d.status},
              updated_at = NOW()
            WHERE id = ${id}
            RETURNING
              id, sku, name, category, brand, supplier,
              unit_price::float8 AS unit_price,
              cost_price::float8 AS cost_price,
              quantity, reorder_level, status, image_data, created_at, updated_at
          `;

      if (updated.length === 0) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      return res.status(200).json({ product: updated[0] });
    } catch (err) {
      if (err && err.code === '23505') {
        return res.status(409).json({ error: 'A product with this SKU already exists.' });
      }
      console.error('PUT /api/products/[id] error:', err);
      return res.status(500).json({ error: 'Failed to update product.' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const deleted = await sql`
        DELETE FROM products
        WHERE id = ${id}
        RETURNING id
      `;
      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      return res.status(200).json({ deletedId: id });
    } catch (err) {
      console.error('DELETE /api/products/[id] error:', err);
      return res.status(500).json({ error: 'Failed to delete product.' });
    }
  }

  res.setHeader('Allow', 'GET, PUT, DELETE');
  return res.status(405).json({ error: 'Method not allowed.' });
};
