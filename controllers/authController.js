const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { getDB } = require('../config/db');
const appEvents = require('../utils/appEvents');

const SALT_ROUNDS = 12;

async function signup(req, res) {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'username, email and password are required' });
  }
  if (typeof username !== 'string' || username.trim().length < 3 || username.trim().length > 30) {
    return res.status(400).json({ message: 'Username must be 3–30 characters' });
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Password must contain at least 8 characters' });
  }

  const users = getDB().collection('users');
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim();
  const existing = await users.findOne({ $or: [
    { email: normalizedEmail },
    { username: { $regex: `^${escapeRegex(normalizedUsername)}$`, $options: 'i' } }
  ] });
  if (existing) return res.status(409).json({ message: 'Email or username already exists' });

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const now = new Date();
  const result = await users.insertOne({
    username: normalizedUsername,
    email: normalizedEmail,
    password: passwordHash,
    role: 'user', // Never accept a role from public signup input.
    createdAt: now
  });

  appEvents.emit('user:registered', { username: normalizedUsername, email: normalizedEmail });
  return res.status(201).json({
    message: 'User registered successfully',
    user: { id: result.insertedId, username: normalizedUsername, email: normalizedEmail, role: 'user' }
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

  const user = await getDB().collection('users').findOne({ email: String(email).trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
  return res.status(200).json({
    message: 'Login successful',
    token,
    user: { id: user._id, username: user.username, email: user.email, role: user.role }
  });
}

function me(req, res) {
  return res.json({ user: {
    id: req.user._id,
    username: req.user.username,
    email: req.user.email,
    role: req.user.role,
    createdAt: req.user.createdAt
  } });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { signup, login, me };
