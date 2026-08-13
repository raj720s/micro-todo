require('dotenv').config();
const express = require('express');
const cors = require('cors');
const todoRoutes = require('./routes');
const { handleEvent } = require('./events');
const { connectWithRetry } = require('./brokerClient');
const { prisma } = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', service: 'todo-service', db: 'sqlite' });
  } catch (error) {
    res.status(503).json({ status: 'error', service: 'todo-service', error: error.message });
  }
});

app.use('/api/todos', todoRoutes);

app.post('/internal/events', async (req, res) => {
  try {
    await handleEvent(req.body);
    res.json({ ok: true });
  } catch (error) {
    console.error('[todo-service] event handler failed:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`todo-service listening on http://localhost:${PORT}`);
  connectWithRetry(['user.registered', 'user.deleted']);
});
