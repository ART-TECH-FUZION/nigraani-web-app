const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const fs = require('fs');
const path = require('path');

const UPLOADS_DIR = path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// @route   POST /api/complaints
// @desc    Create a new complaint
// @access  Private
router.post('/', auth, async (req, res) => {
  const { category, title, description, latitude, longitude, address, severity, ward_id, photos } = req.body;
  const userId = req.user.id;
  const complaintId = `NIG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    const [result] = await db.execute(
      `INSERT INTO complaints 
      (id, user_id, category, title, description, latitude, longitude, address, severity, ward_id, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        complaintId,
        userId,
        category || null,
        title || null,
        description || null,
        latitude !== undefined ? latitude : null,
        longitude !== undefined ? longitude : null,
        address || null,
        severity || 'medium',
        ward_id || null,
        'pending'
      ]
    );

    // Save photos if provided
    if (photos && Array.isArray(photos)) {
      for (const photo of photos) {
        let photoUrl = photo;
        
        if (photo.startsWith('data:image/')) {
          // Parse base64
          const matches = photo.match(/^data:image\/([A-Za-z0-9+-]+);base64,(.+)$/);
          if (matches && matches.length === 3) {
            const ext = matches[1];
            const data = matches[2];
            const buffer = Buffer.from(data, 'base64');
            const filename = `img-${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`;
            const filepath = path.join(UPLOADS_DIR, filename);
            fs.writeFileSync(filepath, buffer);
            
            // Build the static URL
            photoUrl = `http://localhost:5001/uploads/${filename}`;
          }
        }
        
        await db.execute(
          'INSERT INTO complaint_photos (complaint_id, photo_url) VALUES (?, ?)',
          [complaintId, photoUrl]
        );
      }
    }

    // Create initial notification for the user
    await db.execute(
      "INSERT INTO notifications (user_id, type, title, message) VALUES (?, 'status_update', 'Report Registered', ?)",
      [userId, `Your report ${complaintId} has been successfully registered.`]
    );

    res.status(201).json({ id: complaintId, status: 'pending' });
  } catch (err) {
    console.error('Complaint creation error:', err);
    res.status(500).json({ message: 'Server error while filing complaint' });
  }
});

// @route   GET /api/complaints
// @desc    Get all complaints (for public map/admin)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const [complaints] = await db.execute(`
      SELECT c.*, u.full_name as reported_by, w.name as ward_name,
             a.contractor_id, con.full_name as contractor_name, a.deadline, a.budget
      FROM complaints c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN wards w ON c.ward_id = w.id
      LEFT JOIN assignments a ON c.id = a.complaint_id
      LEFT JOIN users con ON a.contractor_id = con.id
      ORDER BY c.created_at DESC
    `);
    
    const [photos] = await db.execute('SELECT complaint_id, photo_url FROM complaint_photos');
    
    const photosMap = {};
    for (const p of photos) {
      if (!photosMap[p.complaint_id]) {
        photosMap[p.complaint_id] = [];
      }
      photosMap[p.complaint_id].push(p.photo_url);
    }
    
    const localized = complaints.map(c => ({
      ...c,
      photos: photosMap[c.id] || []
    }));
    
    res.json(localized);
  } catch (err) {
    console.error('Error fetching complaints:', err);
    res.status(500).json({ message: 'Error fetching complaints', error: err.message });
  }
});

// @route   GET /api/complaints/my
// @desc    Get complaints filed by current user
// @access  Private
router.get('/my', auth, async (req, res) => {
  try {
    const [complaints] = await db.execute(`
      SELECT c.*, w.name as ward_name
      FROM complaints c
      LEFT JOIN wards w ON c.ward_id = w.id
      WHERE c.user_id = ? 
      ORDER BY c.created_at DESC
    `, [req.user.id]);
    
    const [photos] = await db.execute('SELECT complaint_id, photo_url FROM complaint_photos');
    
    const photosMap = {};
    for (const p of photos) {
      if (!photosMap[p.complaint_id]) {
        photosMap[p.complaint_id] = [];
      }
      photosMap[p.complaint_id].push(p.photo_url);
    }
    
    const localized = complaints.map(c => ({
      ...c,
      photos: photosMap[c.id] || []
    }));
    
    res.json(localized);
  } catch (err) {
    console.error('Error fetching my complaints:', err);
    res.status(500).json({ message: 'Error fetching your complaints', error: err.message });
  }
});

module.exports = router;
