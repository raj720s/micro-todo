require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3000;
const TODO_SERVICE_URL = process.env.TODO_SERVICE_URL || 'http://localhost:3001';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3002';
const BROKER_URL = process.env.BROKER_URL || 'http://localhost:3003';

app.use(
  cors({
    origin: true,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use((req, _res, next) => {
  console.log(`[gateway] ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/health', async (_req, res) => {
  const targets = {
    gateway: { status: 'ok' },
    todo: TODO_SERVICE_URL,
    user: USER_SERVICE_URL,
    broker: BROKER_URL,
  };

  const checks = await Promise.all(
    Object.entries(targets)
      .filter(([, value]) => typeof value === 'string')
      .map(async ([name, url]) => {
        try {
          const response = await fetch(`${url}/health`);
          const body = await response.json();
          return [name, body];
        } catch (error) {
          return [name, { status: 'down', error: error.message }];
        }
      })
  );

  res.json({
    status: 'ok',
    service: 'api-gateway',
    upstreams: {
      gateway: targets.gateway,
      ...Object.fromEntries(checks),
    },
  });
});

function onProxyError(err, _req, res) {
  console.error('[gateway] proxy error:', err.message);
  if (!res.headersSent) {
    res.status(502).json({ error: 'Upstream service unavailable' });
  }
}

function proxyTo(target, prefixes) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter: (pathname) => prefixes.some((prefix) => pathname.startsWith(prefix)),
    on: { error: onProxyError },
  });
}

app.use(proxyTo(TODO_SERVICE_URL, ['/api/todos']));
app.use(proxyTo(USER_SERVICE_URL, ['/api/users', '/api/auth']));
// most  imp  concepts 

app.listen(PORT, () => {
  console.log(`api-gateway listening on http://localhost:${PORT}`);
  console.log(`  /api/todos  → ${TODO_SERVICE_URL}`);
  console.log(`  /api/users  → ${USER_SERVICE_URL}`);
  console.log(`  /api/auth   → ${USER_SERVICE_URL}`);
});
