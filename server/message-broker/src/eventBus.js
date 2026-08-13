const { randomUUID } = require('crypto');

class EventBus {
  constructor() {
    this.subscribers = new Map();
    this.eventLog = [];
    this.maxLog = 200;
    this.sseClients = new Set();
  }

  subscribe({ service, callbackUrl, topics }) {
    const id = `${service}-${randomUUID().slice(0, 8)}`;
    const record = {
      id,
      service,
      callbackUrl,
      topics: topics || ['*'],
      createdAt: new Date().toISOString(),
    };
    this.subscribers.set(id, record);
    return record;
  }

  unsubscribe(id) {
    return this.subscribers.delete(id);
  }

  matchTopic(pattern, topic) {
    if (pattern === '*' || pattern === '#') return true;
    if (pattern.endsWith('.*')) {
      const prefix = pattern.slice(0, -1);
      return topic.startsWith(prefix);
    }
    return pattern === topic;
  }

  listSubscribers() {
    return [...this.subscribers.values()];
  }

  listEvents() {
    return this.eventLog;
  }

  addSseClient(res) {
    this.sseClients.add(res);
    res.on('close', () => this.sseClients.delete(res));
  }

  broadcastSse(event) {
    const payload = `event: message\ndata: ${JSON.stringify(event)}\n\n`;
    for (const res of this.sseClients) {
      res.write(payload);
    }
  }

  async publish({ topic, source, data }) {
    const event = {
      id: randomUUID(),
      topic,
      source,
      data: data || {},
      timestamp: new Date().toISOString(),
    };

    this.eventLog.unshift(event);
    if (this.eventLog.length > this.maxLog) this.eventLog.pop();
    this.broadcastSse(event);

    const deliveries = [];
    for (const sub of this.subscribers.values()) {
      const matched = sub.topics.some((pattern) => this.matchTopic(pattern, topic));
      if (!matched) continue;
      deliveries.push(this.deliver(sub, event));
    }

    const results = await Promise.allSettled(deliveries);
    return {
      event,
      delivered: results.filter((r) => r.status === 'fulfilled' && r.value.ok).length,
      failed: results.filter((r) => r.status === 'rejected' || (r.value && !r.value.ok)).length,
    };
  }

  async deliver(subscriber, event, attempt = 1) {
    try {
      const response = await fetch(subscriber.callbackUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Event-Id': event.id,
          'X-Event-Topic': event.topic,
        },
        body: JSON.stringify(event),
      });

      if (!response.ok && attempt < 3) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
        return this.deliver(subscriber, event, attempt + 1);
      }

      return { ok: response.ok, subscriber: subscriber.service, status: response.status };
    } catch (error) {
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
        return this.deliver(subscriber, event, attempt + 1);
      }
      console.error(`[broker] deliver failed → ${subscriber.service}:`, error.message);
      return { ok: false, subscriber: subscriber.service, error: error.message };
    }
  }
}

module.exports = { EventBus };
