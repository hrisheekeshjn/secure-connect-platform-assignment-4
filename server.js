require('dotenv').config();
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { connectDB, closeDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
const adminRoutes = require('./routes/adminRoutes');
const configureChat = require('./sockets/chatSocket');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set in .env and contain at least 32 characters.');
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_ORIGIN || '*', methods: ['GET', 'POST'] }
});

app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));

app.get('/', (req, res) => res.json({
  message: 'Secure Connect and Communication Platform API',
  status: 'running',
  endpoints: ['/api/auth/signup', '/api/auth/login', '/api/auth/me', '/api/notes', '/api/admin/users']
}));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((error, req, res, next) => {
  console.error('[ERROR]', error);
  if (error && error.code === 11000) {
    return res.status(409).json({ message: 'Email or username already exists' });
  }
  return res.status(500).json({ message: 'Internal server error' });
});

async function start() {
  await connectDB();
  configureChat(io);
  const port = Number(process.env.PORT) || 5000;
  server.listen(port, () => console.log(`Server listening at http://localhost:${port}`));
}

async function shutdown() {
  console.log('Shutting down server...');
  server.close(async () => {
    await closeDB();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
