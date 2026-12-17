-- Product Inventory System Schema (Neon Postgres)
-- Developed by Safi Ahmad, BSCS 5th Semester, Qarshi University
-- Note: In Neon SQL Editor, you can run this entire script at once.
-- If your SQL editor requires single statements, run each CREATE/INSERT statement one at a time.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(60) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  brand VARCHAR(80) NOT NULL,
  supplier VARCHAR(120) NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  cost_price NUMERIC(10, 2) NOT NULL CHECK (cost_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  reorder_level INTEGER NOT NULL CHECK (reorder_level >= 0),
  status VARCHAR(30) NOT NULL CHECK (status IN ('In Stock', 'Low Stock', 'Out of Stock', 'Discontinued')),
  image_data TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products (status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);

INSERT INTO products (
  sku, name, category, brand, supplier,
  unit_price, cost_price, quantity, reorder_level, status, image_data
) VALUES
  ('PRD-1001', 'ProBook 15 Laptop', 'Electronics', 'HP', 'TechSource Distributors', 899.99, 710.00, 24, 5, 'In Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PUQmAQBQAwfuzkA0sZDILWeZKCMOThQ2ws47rGd3iBwH0wZeA835HFEAXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdA91/AxALoxgM2hDP2/KGQwb4AAAAASUVORK5CYII='),
  ('PRD-1002', 'UltraSharp 27 Monitor', 'Electronics', 'Dell', 'TechSource Distributors', 349.50, 265.00, 14, 4, 'In Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbUlEQVR4nO3PUQmAQBQAwbOQRYzjj3GMeiWE4cnCBthZx32NbvGDAPrgS8D5PiMKoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6D7L2BiAXTjARtLFGbP0g1GKQAAAABJRU5ErkJggg=='),
  ('PRD-1003', 'Mechanical Keyboard K8', 'Accessories', 'Keychron', 'Global Peripherals Ltd', 95.00, 62.00, 4, 10, 'Low Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PAQmAQBAAwY9jNQvZxULmMMQLw8nCBNhd97lG8wUN6IIvB57rGKEBrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAe2/AxP5ggZ0waYXektZ6ceTPUkAAAAASUVORK5CYII='),
  ('PRD-1004', 'Ergonomic Mesh Chair', 'Furniture', 'Herman Miller', 'OfficeCraft Co', 420.00, 310.00, 8, 3, 'In Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PAQmAQBAAwY9jDUNYwzgWstiXEIaThQ2ws87jGd3iBwH0wZeA+3pHFEAXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdA91/AxALoxgM2Qt9nC4bGAeUAAAAASUVORK5CYII='),
  ('PRD-1005', 'Gigabit 24-Port Switch', 'Networking', 'TP-Link', 'NetLink Supplies', 159.99, 112.00, 0, 5, 'Out of Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PQQ2AQBDAwBPBGy+80YkhFJ0JksmSJhXQWc9xjm7xgwD64EvAe90jCqALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAug+y9gYgF04wEbesXm3rPHBowAAAAASUVORK5CYII='),
  ('PRD-1006', 'Wireless Presenter R400', 'Accessories', 'Logitech', 'Global Peripherals Ltd', 49.99, 31.50, 32, 8, 'In Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PAQmAQBAAwY9jTmsYwhrGMsQLw8nCBNhd67xm8wUN6IIPB477GaEBrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAa0BrQGtAe2/AyP5ggZ0wZ4XTWsJ6VjQ7q4AAAAASUVORK5CYII='),
  ('PRD-1007', 'LaserJet Pro Printer', 'Office Supplies', 'HP', 'PrintHub Wholesale', 279.00, 215.00, 3, 5, 'Low Stock', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PUQmAQBQAwfu2kA0sZDUL2eRKCMOThQ2ws57rGN3iBwH0wZeA9z5HFEAXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdAF0AXQBdA91/AxALoxgM2pOW3C9yulXwAAAAASUVORK5CYII='),
  ('PRD-1008', 'USB-C Multiport Dock (Gen 1)', 'Accessories', 'Anker', 'TechSource Distributors', 69.00, 44.00, 0, 5, 'Discontinued', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAbklEQVR4nO3PQQ2AQBDAwPPHGweI4I0DHJ8JksmSJhXQWcd5jW7xgwD64EvA/bwjCqALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAugC6ALoAug+y9gYgF04wEbdDG3C6GfCTMAAAAASUVORK5CYII=');
