#!/usr/bin/env node
/**
 * Local development server for testing static files and Vercel API functions.
 * Usage: node scripts/dev-server.mjs
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnv();

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function enhanceRes(res) {
  res.status = function status(code) {
    res.statusCode = code;
    return res;
  };
  res.json = function json(data) {
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(data));
    return res;
  };
  return res;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 2 * 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(raw);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"
  );

  // Route /api/*
  if (pathname.startsWith('/api/')) {
    enhanceRes(res);
    req.query = Object.fromEntries(urlObj.searchParams.entries());
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      try {
        req.body = await readJsonBody(req);
      } catch {
        return res.status(413).json({ error: 'Payload too large.' });
      }
    }

    let handlerPath = null;
    if (pathname === '/api/auth/login') {
      handlerPath = '../api/auth/login.js';
    } else if (pathname === '/api/auth/logout') {
      handlerPath = '../api/auth/logout.js';
    } else if (pathname === '/api/auth/me') {
      handlerPath = '../api/auth/me.js';
    } else if (pathname === '/api/products') {
      handlerPath = '../api/products/index.js';
    } else if (pathname.startsWith('/api/products/')) {
      const idPart = pathname.slice('/api/products/'.length).replace(/\/+$/, '');
      if (idPart && !idPart.includes('/')) {
        req.query.id = idPart;
        handlerPath = '../api/products/[id].js';
      }
    }

    if (!handlerPath) {
      return res.status(404).json({ error: 'API route not found.' });
    }

    try {
      const handler = require(handlerPath);
      return await handler(req, res);
    } catch (err) {
      console.error('Unhandled API error:', err);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }

  // Serve static files from public/
  let relPath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Not Found');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Product Inventory System running at http://localhost:${PORT}`);
});
