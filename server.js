// server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
  } else {
    res.writeHead(404);
    res.end();
  }
});

const wss = new WebSocketServer({ server, path: '/ws' });
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log('Client connected. Total:', clients.size);

  ws.on('message', (data) => {
    let msg;
    try { msg = JSON.parse(data); } catch { return; }

    const user = (msg.user || 'Guest').trim();
    const text = (msg.text || '').trim();
    if (!text) return;

    const broadcastMsg = JSON.stringify({
      type: 'message',
      user,
      text,
      time: new Date().toISOString()
    });

    // SEND TO ALL CLIENTS (including sender)
    clients.forEach(client => {
      if (client.readyState === client.OPEN) {
        client.send(broadcastMsg);
      }
    });
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log('Client disconnected. Total:', clients.size);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Chat server LIVE on port ${PORT}`);
  console.log(`WebSocket: wss://your-app.up.railway.app/ws`);
});
// Add at bottom of server.js (after server.listen)
setInterval(async () => {
  try {
    await fetch(`http://localhost:${PORT}/`);  // Self-ping root
  } catch (e) { console.log('Self-ping failed:', e); }
}, 600000);  // 10 min
