require('dotenv').config();
const express = require('express');
const cors = require('cors');
const userRoutes = require('./routes');
const { handleEvent } = require('./events');
const { connectWithRetry } = require('./brokerClient');
const { prisma } = require('./db');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', service: 'user-service', db: 'sqlite' });
  } catch (error) {
    res.status(503).json({ status: 'error', service: 'user-service', error: error.message });
  }
});

app.use('/api/users', userRoutes);
app.use('/api/auth', userRoutes);

app.post('/internal/events', async (req, res) => {
  try {
    await handleEvent(req.body);
    res.json({ ok: true });
  } catch (error) {
    console.error('[user-service] event handler failed:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`user-service listening on http://localhost:${PORT}`);
  connectWithRetry(['todo.created', 'todo.deleted', 'todo.completed', 'todo.uncompleted']);
});
