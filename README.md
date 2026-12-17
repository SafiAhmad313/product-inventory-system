# Product Inventory System

A full-stack CRUD web application for managing products, built with **HTML, Bootstrap 5, jQuery, jQuery DataTables**, **Vercel Serverless Functions (Node.js)**, and **Neon Postgres**.

**Developed by:** Safi Ahmad, BSCS 5th Semester, Qarshi University

---

## Features

- **10 Product Fields + 1 Product Image:**
  1. `sku` — Product SKU (unique)
  2. `name` — Product Name
  3. `category` — Category
  4. `brand` — Brand / Manufacturer
  5. `supplier` — Supplier Name
  6. `unit_price` — Unit Price ($)
  7. `cost_price` — Cost Price ($)
  8. `quantity` — Quantity in Stock
  9. `reorder_level` — Reorder Level
  10. `status` — Status (`In Stock`, `Low Stock`, `Out of Stock`, `Discontinued`)
  - **Image** — JPG, PNG, or WebP, automatically resized in the browser to under 500 KB, validated by MIME type, magic bytes, and size on the server, and stored in Neon Postgres.
- **Main Dashboard (`index.html`):**
  - Summary cards (Total Products, Total Units in Stock, Inventory Retail Value, Low / Out of Stock count)
  - jQuery DataTables with search, sorting, pagination, and status filter
  - Row image thumbnails with click-to-enlarge modal popup
  - Add, View, Edit, and Delete modals (with delete confirmation)
  - CSV Export, Print, and Dark Mode toggle (Bootstrap 5.3 `data-bs-theme`)
  - All CSS and JS libraries bundled locally in `public/vendor/` (no CDN links, no custom `styles.css`, no inline styles)
- **Authentication & Security:**
  - Separate `login.html` page and Logout button (no public sign-up)
  - Passwords hashed with `bcryptjs`
  - Session stored in an HMAC-SHA256 signed, `HttpOnly`, `SameSite=Lax`, `Secure` (on HTTPS/production) cookie
  - Every `/api/products*` and `/api/auth/me` route verifies the session cookie
  - Parameterized SQL queries via `@neondatabase/serverless`
  - Server-side validation and HTML-escaping on all rendered data

---

## 1. Database Setup (Neon Postgres)

1. Create a free project at [Neon](https://neon.tech) and copy your **Connection String** (`DATABASE_URL`), e.g.:
   ```
   postgresql://neondb_owner:PASSWORD@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
2. Open the **Neon SQL Editor** in your Neon Console.
3. Paste the contents of `schema.sql` and click **Run**.
   - **SQL Editor Note:** Neon's SQL Editor supports running all statements in `schema.sql` together at once. If you use a stricter SQL client that only executes one statement at a time, run the `CREATE TABLE users`, `CREATE TABLE products`, `CREATE INDEX` statements, and the `INSERT INTO products` statement one by one.

---

## 2. Local Setup & Creating the Admin Account

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set:
   - `DATABASE_URL` — your Neon Postgres connection string
   - `SESSION_SECRET` — a strong random secret (at least 32 characters). Generate one with:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
3. **Create your admin account (no public sign-up):**
   Run the helper script with your chosen username, password (min 8 characters), and full name:
   ```bash
   node scripts/create-admin.js admin "YourStrongPassword123!" "Safi Ahmad"
   ```
4. **Run locally:**
   ```bash
   node scripts/dev-server.js
   ```
   Open `http://localhost:3000/login.html` in your browser.

---

## 3. Deployment to Vercel

### Option A: Using Vercel CLI
1. Install Vercel CLI if not installed:
   ```bash
   npm install -g vercel
   ```
2. Link and deploy:
   ```bash
   vercel
   ```
3. Add your environment variables in Vercel (for Production, Preview, and Development):
   ```bash
   vercel env add DATABASE_URL
   vercel env add SESSION_SECRET
   ```
4. Deploy to production:
   ```bash
   vercel --prod
   ```

### Option B: Using GitHub + Vercel Dashboard
1. Push this project folder to a GitHub repository (do **not** commit `.env`).
2. In the [Vercel Dashboard](https://vercel.com), click **Add New Project** and import your repository.
3. Keep the default framework preset (**Other**).
4. Under **Environment Variables**, add `DATABASE_URL` and `SESSION_SECRET`.
5. Click **Deploy**.

---

## 4. Redeployment

Whenever you update the code:
- **With Vercel CLI:** Run `vercel --prod` from the project root.
- **With GitHub Integration:** Commit and push your changes to your main branch; Vercel automatically builds and redeploys.
- **If you change `schema.sql`:** Run any new SQL migrations in the Neon SQL Editor before or right after redeploying.
