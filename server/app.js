const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer((req, res) => {
	if (req.url === '/health') {
		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(JSON.stringify({ ok: true }));
		return;
	}

	res.writeHead(200, { 'Content-Type': 'text/plain' });
	res.end('Socket.IO server is running');
});

const io = new Server(httpServer, {
	cors: {
		origin: 'http://localhost:5173',
		methods: ['GET', 'POST']
	}
});

io.on('connection', (socket) => {
	console.log(`Socket connected: ${socket.id}`);

	socket.emit('server:welcome', {
		message: 'Connected to Socket.IO server',
		socketId: socket.id
	});

	socket.on('client:ping', (payload) => {
		socket.emit('server:pong', {
			receivedAt: Date.now(),
			payload
		});
	});

	socket.on('disconnect', (reason) => {
		console.log(`Socket disconnected: ${socket.id} (${reason})`);
	});
});

httpServer.listen(PORT, () => {
	console.log(`Socket.IO server listening on http://localhost:${PORT}`);
});
