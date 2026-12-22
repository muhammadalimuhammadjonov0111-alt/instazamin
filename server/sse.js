const { getUserByToken } = require('./auth');

const sseClients = new Map(); // userId -> Set(res)

function sseSend(userId, event, data) {
  const set = sseClients.get(Number(userId));
  if (!set) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) {
    try {
      res.write(payload);
    } catch {
      /* ignore broken pipe */
    }
  }
}

function isOnline(userId) {
  return sseClients.has(Number(userId));
}

function eventsHandler(req, res) {
  const user = getUserByToken(req.query.token);
  if (!user) return res.status(401).end();

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 3000\n\n');

  if (!sseClients.has(user.id)) sseClients.set(user.id, new Set());
  sseClients.get(user.id).add(res);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => {
    clearInterval(heartbeat);
    const set = sseClients.get(user.id);
    if (set) {
      set.delete(res);
      if (!set.size) sseClients.delete(user.id);
    }
  });
}

module.exports = { sseSend, isOnline, eventsHandler };
