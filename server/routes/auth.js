import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import db from '../db.js';
import { JWT_SECRET, authenticateToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

const registerSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['citizen', 'municipal_staff']).default('citizen')
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

// POST /api/auth/register
router.post('/register', authLimiter, (req, res) => {
  try {
    const parsed = registerSchema.parse(req.body);

    const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(parsed.email, parsed.username);
    if (existing) {
      return res.status(400).json({ error: 'Username or Email is already registered.' });
    }

    const saltRounds = 10;
    const passwordHash = bcrypt.hashSync(parsed.password, saltRounds);

    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, role, karma_points, badges)
      VALUES (?, ?, ?, ?, 10, ?)
    `).run(parsed.username, parsed.email, passwordHash, parsed.role, JSON.stringify(['New Civic Hero']));

    const user = {
      id: result.lastInsertRowid,
      username: parsed.username,
      email: parsed.email,
      role: parsed.role,
      karma_points: 10,
      badges: ['New Civic Hero']
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({ message: 'Registration successful!', token, user });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input fields', details: err.errors });
    }
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, (req, res) => {
  try {
    const parsed = loginSchema.parse(req.body);

    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(parsed.email);
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    const isValidPassword = bcrypt.compareSync(parsed.password, userRow.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    const user = {
      id: userRow.id,
      username: userRow.username,
      email: userRow.email,
      role: userRow.role,
      karma_points: userRow.karma_points,
      badges: JSON.parse(userRow.badges || '[]')
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({ message: 'Login successful!', token, user });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid login details format.' });
    }
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, (req, res) => {
  const userRow = db.prepare('SELECT id, username, email, role, karma_points, badges FROM users WHERE id = ?').get(req.user.id);
  if (!userRow) return res.status(404).json({ error: 'User profile not found.' });
  
  userRow.badges = JSON.parse(userRow.badges || '[]');
  res.json({ user: userRow });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully.' });
});

// DELETE /api/auth/account - Account deletion with report anonymization (Requirement 7)
router.delete('/account', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    // Anonymize user's reported issues instead of deleting public community data
    db.prepare('UPDATE issues SET reporter_id = NULL WHERE reporter_id = ?').run(userId);

    // Delete user profile credentials
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    res.clearCookie('token');
    res.json({ message: 'Account permanently deleted and personal data erased. Your community reports have been anonymized.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete account.' });
  }
});

export default router;
