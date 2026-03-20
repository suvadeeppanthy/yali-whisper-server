const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

const clients = new Map();

wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const userId = url.searchParams.get('userId');

    if (userId) {
        clients.set(userId, ws);
        console.log(`✅ Connected: ${userId} | Online: ${clients.size}`);
    }

    ws.on('message', (data) => {
        try {
            const msg = JSON.parse(data);
            if (msg.to && clients.has(msg.to)) {
                msg.from = userId;
                clients.get(msg.to).send(JSON.stringify(msg));
                console.log(`📨 ${userId} → ${msg.to} [${msg.type}]`);
            }
        } catch (e) {
            console.error('Error:', e.message);
        }
    });

    ws.on('close', () => {
        if (userId) {
            clients.delete(userId);
            console.log(`❌ Disconnected: ${userId} | Online: ${clients.size}`);
        }
    });

    ws.on('error', (err) => console.error('WS error:', err.message));

    // Keep connection alive with ping
    const pingInterval = setInterval(() => {
        if (ws.readyState === ws.OPEN) ws.ping();
    }, 30000);

    ws.on('close', () => clearInterval(pingInterval));
});

// HTTP health check endpoint (Render needs this to confirm service is up)
const http = require('http');
const healthServer = http.createServer((req, res) => {
    res.writeHead(200);
    res.end('Yali Whisper server is running ✅');
});
healthServer.listen(process.env.HEALTH_PORT || 3000);

console.log(`🚀 Yali Whisper signaling server started on port ${PORT}`);