/* Aether Strike multiplayer server — WebSocket rooms relay.
   First player in a room = host (authority for seed/waves/bots/boss,
   same protocol as the PeerJS fallback). Server relays messages:
   {to:'host'|'all'|playerId, except?, msg} -> {from, msg}.
   Also serves the built frontend from ../dist when present.
   Run: npm run server   (PORT env, default 8080) */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8080;
const DIST = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

const http = createServer(async (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, rooms: rooms.size,
      players: [...rooms.values()].reduce((n, r) => n + r.clients.size, 0) }));
  }
  try {
    const path = normalize(join(DIST, req.url === '/' ? 'index.html' : req.url.split('?')[0]));
    if (!path.startsWith(DIST)) throw new Error('bad path');
    const data = await readFile(path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Aether Strike server running. Build the frontend (npm run build) to serve the game here.');
  }
});

/** room code -> { hostId, clients: Map<id, ws> } */
const rooms = new Map();
let nextId = 1;

const wss = new WebSocketServer({ server: http, maxPayload: 64 * 1024 });

function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }

wss.on('connection', (ws) => {
  let room = null, myId = null, isHost = false;
  const joinTimer = setTimeout(() => ws.close(4001, 'join timeout'), 10000);

  ws.on('message', (raw) => {
    let data; try { data = JSON.parse(raw); } catch { return; }

    if (data.t === '__join' && !room) {
      clearTimeout(joinTimer);
      const code = String(data.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      if (code.length < 4) return send(ws, { t: '__error', text: 'Invalid room code' });
      let r = rooms.get(code);
      if (!r) {
        if (!data.wantHost) return send(ws, { t: '__error', text: 'Room ' + code + ' not found — host may be offline' });
        r = { hostId: null, clients: new Map() };
        rooms.set(code, r);
      }
      if (r.clients.size >= 16) return send(ws, { t: '__error', text: 'Room full (16 players)' });
      myId = 'p' + (nextId++);
      isHost = !r.hostId;
      if (isHost) r.hostId = myId;
      room = r;
      r.clients.set(myId, ws);
      send(ws, { t: '__welcome', role: isHost ? 'host' : 'guest', id: myId, room: code });
      return;
    }

    if (!room || !data.msg) return;
    const from = isHost ? 'host' : myId;
    const out = { from, msg: data.msg };
    if (data.to === 'host') {
      const host = room.clients.get(room.hostId);
      if (host && host !== ws) send(host, out);
    } else if (data.to === 'all') {
      for (const [id, client] of room.clients) {
        if (client === ws) continue;
        if (data.except && (id === data.except || (data.except === 'host' && id === room.hostId))) continue;
        send(client, out);
      }
    } else {
      const target = data.to === 'host' ? room.clients.get(room.hostId) : room.clients.get(data.to);
      if (target && target !== ws) send(target, out);
    }
  });

  ws.on('close', () => {
    clearTimeout(joinTimer);
    if (!room) return;
    room.clients.delete(myId);
    const leaveId = isHost ? 'host' : myId;
    for (const client of room.clients.values()) send(client, { t: '__leave', id: leaveId });
    if (isHost) {
      // Host left: close the room (guests fall back to single player).
      for (const client of room.clients.values()) client.close(4002, 'host left');
      for (const [code, r] of rooms) if (r === room) rooms.delete(code);
    } else if (room.clients.size === 0) {
      for (const [code, r] of rooms) if (r === room) rooms.delete(code);
    }
  });
});

http.listen(PORT, () => console.log(`Aether Strike server on :${PORT} (ws + static dist)`));
