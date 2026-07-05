const express = require('express');
const router = express.Router();
const pool = require('../db');
const jwt = require('jsonwebtoken');

// Middleware to verify Admin
const isAdmin = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ message: 'Admin access required' });
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Middleware to verify Contractor
const isContractor = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'contractor' && decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Contractor access required' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// --- ADMIN ENDPOINTS ---

// @route   GET /api/management/admin/complaints
// @desc    Get all complaints for municipal oversight
router.get('/admin/complaints', isAdmin, async (req, res) => {
  try {
    const [complaints] = await pool.query(`
      SELECT c.*, u.full_name as reported_by, w.name as ward_name
      FROM complaints c
      JOIN users u ON c.user_id = u.id
      JOIN wards w ON c.ward_id = w.id
      ORDER BY c.created_at DESC
    `);
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   GET /api/management/admin/contractors
// @desc    List all contractors for assignment dropdown
router.get('/admin/contractors', isAdmin, async (req, res) => {
  try {
    const [contractors] = await pool.query("SELECT id, full_name, role FROM users WHERE role = 'contractor'");
    res.json(contractors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   POST /api/management/admin/assign
// @desc    Assign a complaint to a contractor
router.post('/admin/assign', isAdmin, async (req, res) => {
  const { complaint_id, contractor_id, deadline, budget } = req.body;
  try {
    // 1. Create assignment
    await pool.query(
      'INSERT INTO assignments (complaint_id, contractor_id, deadline, budget) VALUES (?, ?, ?, ?)',
      [complaint_id, contractor_id, deadline, budget]
    );

    // 2. Update complaint status
    await pool.query("UPDATE complaints SET status = 'assigned' WHERE id = ?", [complaint_id]);

    res.json({ message: 'Task assigned successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- CONTRACTOR ENDPOINTS ---

// @route   GET /api/management/contractor/tasks
// @desc    Get tasks assigned to the logged-in contractor
router.get('/contractor/tasks', isContractor, async (req, res) => {
  try {
    const [tasks] = await pool.query(`
      SELECT a.*, c.title, c.description, c.address, c.status as complaint_status
      FROM assignments a
      JOIN complaints c ON a.complaint_id = c.id
      WHERE a.contractor_id = ?
    `, [req.user.id]);
    
    const [photos] = await pool.query('SELECT complaint_id, photo_url FROM complaint_photos');
    
    const photosMap = {};
    for (const p of photos) {
      if (!photosMap[p.complaint_id]) {
        photosMap[p.complaint_id] = [];
      }
      photosMap[p.complaint_id].push(p.photo_url);
    }
    
    const localized = tasks.map(t => ({
      ...t,
      photos: photosMap[t.complaint_id] || []
    }));
    
    res.json(localized);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @route   PUT /api/management/tasks/:id/status
// @desc    Update task/complaint status
router.put('/tasks/:id/status', isContractor, async (req, res) => {
  const { status } = req.body; // e.g., 'in_progress', 'resolved'
  const complaintId = req.params.id;

  try {
    await pool.query('UPDATE complaints SET status = ? WHERE id = ?', [status, complaintId]);
    res.json({ message: 'Status updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
