const BROKER_URL = process.env.BROKER_URL || 'http://localhost:3003';
const SELF_URL = process.env.SELF_URL || 'http://localhost:3001';
const SERVICE = 'todo-service';

async function publish(topic, data) {
  try {
    const response = await fetch(`${BROKER_URL}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, source: SERVICE, data }),
    });
    if (!response.ok) {
      console.warn(`[${SERVICE}] publish ${topic} failed:`, response.status);
    }
  } catch (error) {
    console.warn(`[${SERVICE}] broker unavailable, skipped ${topic}:`, error.message);
  }
}

async function subscribe(topics) {
  try {
    const response = await fetch(`${BROKER_URL}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service: SERVICE,
        callbackUrl: `${SELF_URL}/internal/events`,
        topics,
      }),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    console.log(`[${SERVICE}] subscribed to ${topics.join(', ')}`);
    return true;
  } catch (error) {
    console.warn(`[${SERVICE}] subscribe failed:`, error.message);
    return false;
  }
}

function connectWithRetry(topics, intervalMs = 3000) {
  const attempt = async () => {
    const ok = await subscribe(topics);
    if (!ok) setTimeout(attempt, intervalMs);
  };
  attempt();
}

module.exports = { publish, subscribe, connectWithRetry };
