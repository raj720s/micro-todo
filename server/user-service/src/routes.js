const express = require('express');
const bcrypt = require('bcryptjs');
const { prisma } = require('./db');
const { signToken, publicUser, authRequired } = require('./auth');
const { publish } = require('./brokerClient');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name: String(name).trim(),
      email: email.toLowerCase().trim(),
      password: hashed,
    },
  });

  await publish('user.registered', {
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  res.status(201).json({ user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return res.status(401).json({ error: 'Invalid email or password' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: 'Invalid email or password' });

  const token = signToken(user);
  await publish('user.logged_in', { userId: user.id, email: user.email });

  res.json({ token, user: publicUser(user) });
});

async function sendProfile(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(publicUser(user));
}

router.get('/profile', authRequired, sendProfile);
router.get('/user', authRequired, sendProfile);

module.exports = router;
