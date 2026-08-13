require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { EventBus } = require('./eventBus');

const app = express();
const bus = new EventBus();
const PORT = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'message-broker',
    subscribers: bus.listSubscribers().length,
    events: bus.listEvents().length,
  });
});

app.post('/subscribe', (req, res) => {
  const { service, callbackUrl, topics } = req.body || {};
  if (!service || !callbackUrl) {
    return res.status(400).json({ error: 'service and callbackUrl are required' });
  }

  const existing = bus.listSubscribers().find(
    (s) => s.service === service && s.callbackUrl === callbackUrl
  );
  if (existing) {
    existing.topics = topics || existing.topics;
    return res.json({ subscriber: existing, reused: true });
  }

  const subscriber = bus.subscribe({ service, callbackUrl, topics });
  console.log(`[broker] subscribed ${service} → ${callbackUrl} (${subscriber.topics.join(', ')})`);
  res.status(201).json({ subscriber });
});

app.delete('/subscribe/:id', (req, res) => {
  const removed = bus.unsubscribe(req.params.id);
  res.json({ removed });
});

app.get('/subscribers', (_req, res) => {
  res.json(bus.listSubscribers());
});

app.post('/publish', async (req, res) => {
  const { topic, source, data } = req.body || {};
  if (!topic || !source) {
    return res.status(400).json({ error: 'topic and source are required' });
  }

  const result = await bus.publish({ topic, source, data });
  console.log(`[broker] ${topic} from ${source} → delivered ${result.delivered}`);
  res.status(202).json(result);
});

app.get('/events', (_req, res) => {
  res.json(bus.listEvents());
});

app.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  res.write('event: ready\ndata: {"ok":true}\n\n');
  bus.addSseClient(res);
});

app.listen(PORT, () => {
  console.log(`Custom event broker listening on http://localhost:${PORT}`);
  console.log(`  POST /publish     publish an event`);
  console.log(`  POST /subscribe   register a service webhook`);
  console.log(`  GET  /events      inspect recent events`);
  console.log(`  GET  /stream      live SSE feed`);
});
