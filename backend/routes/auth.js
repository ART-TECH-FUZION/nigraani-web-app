const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const SALT_ROUNDS = 10;

// @route   POST /api/auth/register
// @desc    Register a new user
router.post('/register', async (req, res) => {
  const { full_name, email, password, phone, role } = req.body;

  try {
    // 1. Check if user exists
    const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // 3. Insert user
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      [full_name, email, hashedPassword, phone, role || 'citizen']
    );

    const userId = result.insertId;

    // 4. Create JWT
    const token = jwt.sign(
      { id: userId, role: role || 'citizen' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: userId,
        full_name,
        email,
        role: role || 'citizen'
      }
    });

  } catch (err) {
    console.error('Registration error:', err.message);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Find user with ward name
    const [users] = await pool.query(`
      SELECT u.*, w.name as ward_name 
      FROM users u 
      LEFT JOIN wards w ON u.ward_id = w.id 
      WHERE u.email = ?
    `, [email]);
    
    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = users[0];

    // 2. Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // 3. Create JWT
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        avatar_url: user.avatar_url,
        ward_id: user.ward_id,
        phone: user.phone,
        ward_name: user.ward_name
      }
    });

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
router.put('/profile', async (req, res) => {
  const { full_name, phone, ward_id, avatar_url } = req.body;
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'No token, authorization denied' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    // Build update query dynamically based on provided fields
    let query = 'UPDATE users SET ';
    const params = [];
    if (full_name) {
      query += 'full_name = ?, ';
      params.push(full_name);
    }
    if (phone) {
      query += 'phone = ?, ';
      params.push(phone);
    }
    if (ward_id) {
      query += 'ward_id = ?, ';
      params.push(ward_id);
    }
    if (avatar_url) {
      query += 'avatar_url = ?, ';
      params.push(avatar_url);
    }

    // Remove trailing comma and space
    query = query.slice(0, -2);
    query += ' WHERE id = ?';
    params.push(userId);

    // Fetch updated user with ward name
    const [users] = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.role, u.phone, u.ward_id, u.avatar_url, w.name as ward_name
      FROM users u
      LEFT JOIN wards w ON u.ward_id = w.id
      WHERE u.id = ?
    `, [userId]);
    
    res.json({
      message: 'Profile updated successfully',
      user: users[0]
    });

  } catch (err) {
    console.error('Profile update error:', err.message);
    res.status(401).json({ message: 'Token is not valid' });
  }
});

module.exports = router;
