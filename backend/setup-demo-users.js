const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({path: './backend/.env'});

async function setupTestUsers() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'nigraani_db'
  });

  try {
    const passwordHash = await bcrypt.hash('password123', 10);
    
    // 1. Ensure Wards
    await connection.query("INSERT IGNORE INTO wards (id, name, total_budget) VALUES (15, 'Ward 15 - Kothrud', 7500000.00)");
    
    // 2. Ensure Users
    const users = [
      ['Citizen One', 'citizen@example.com', passwordHash, 'citizen'],
      ['Admin One', 'admin@example.com', passwordHash, 'admin'],
      ['Contractor Main', 'contractor@example.com', passwordHash, 'contractor'],
      ['Rajesh Patil (Buildcon)', 'contractor2@example.com', passwordHash, 'contractor'],
      ['Amit Shinde (PowerGrid)', 'contractor3@example.com', passwordHash, 'contractor'],
      ['Suhas Joshi (Clean Pune)', 'contractor4@example.com', passwordHash, 'contractor']
    ];

    for (const [name, email, pass, role] of users) {
      await connection.query(
        "INSERT INTO users (full_name, email, password_hash, role, ward_id) VALUES (?, ?, ?, ?, 15) ON DUPLICATE KEY UPDATE role = ?",
        [name, email, pass, role, role]
      );
      console.log(`✅ User ${email} (${role}) ensured.`);
    }

    // 3. Ensure Contractor Profiles
    const contractorEmails = [
      ['contractor@example.com', 'Nigrani Swift Fix', 'Public Works'],
      ['contractor2@example.com', 'Patil Buildcon Ltd', 'Roads & Infrastructure'],
      ['contractor3@example.com', 'Shinde Electricals', 'Streetlights & Power'],
      ['contractor4@example.com', 'Joshi Waste Management', 'Sanitation & Waste']
    ];

    for (const [email, agency, dept] of contractorEmails) {
      const [conUser] = await connection.query("SELECT id FROM users WHERE email = ?", [email]);
      const conId = conUser[0].id;
      await connection.query(
        "INSERT INTO contractors (user_id, agency_name, department) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE agency_name = ?, department = ?",
        [conId, agency, dept, agency, dept]
      );
      console.log(`✅ Contractor profile for ${email} ensured.`);
    }

    // 4. Ensure Citizen User ID for complaints
    const [citUser] = await connection.query("SELECT id FROM users WHERE email = 'citizen@example.com'");
    const citizenId = citUser[0].id;

    // 5. Seed Dummy Complaints
    console.log("🏗️ Seeding dummy complaints...");
    
    // Clear old complaints and assignments to make it clean
    await connection.query("DELETE FROM assignments");
    await connection.query("DELETE FROM complaint_photos");
    await connection.query("DELETE FROM complaints");

    const complaints = [
      ['NIG-2026-8712', citizenId, 'roads', 'Severe Potholes on Deccan Highway', 'Multiple large potholes causing traffic congestion and accidental risk near Deccan gymkhana.', 18.5192, 73.8415, 'Deccan Gymkhana, Pune', 'high', 14, 'pending'],
      ['NIG-2026-3489', citizenId, 'water', 'Major Water Pipeline Leakage', 'Fresh drinking water is leaking rapidly onto the main road near Kothrud bus depot.', 18.5074, 73.8077, 'Kothrud Bus Stand Road, Pune', 'medium', 15, 'assigned'],
      ['NIG-2026-6721', citizenId, 'electricity', 'Loose High-Voltage Cables', 'Loose electric wire hanging near the children play park in Aundh, posing immediate danger.', 18.5580, 73.8075, 'Aundh Activity Park, Pune', 'high', 8, 'in_progress'],
      ['NIG-2026-1102', citizenId, 'sanitation', 'Overflowing Garbage Dumpster', 'Municipal garbage container has been overflowing for the last three days creating bad odor.', 18.5362, 73.8940, 'Koregaon Park Lane 5, Pune', 'low', 19, 'resolved'],
      ['NIG-2026-4401', citizenId, 'roads', 'Cracked Pavement & Footpath', 'The concrete sidewalk pavement is severely cracked and blocked near Aundh High Street.', 18.5595, 73.8062, 'Aundh Road, Pune', 'medium', 8, 'pending'],
      ['NIG-2026-9021', citizenId, 'sanitation', 'Clogged Drainage & Overflow', 'Main sewer line is backed up causing grey water flood near Deccan gymkhana shops.', 18.5201, 73.8405, 'FC Road, Deccan, Pune', 'high', 14, 'assigned']
    ];

    for (const [id, userId, cat, title, desc, lat, lon, addr, sev, wardId, status] of complaints) {
      await connection.query(
        `INSERT INTO complaints 
        (id, user_id, category, title, description, latitude, longitude, address, severity, ward_id, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, cat, title, desc, lat, lon, addr, sev, wardId, status]
      );
    }
    console.log("✅ Dummy complaints seeded successfully.");

    // 6. Seed Photos using real files from uploads directory
    console.log("🏗️ Seeding real uploads dummy photos...");
    const photoData = [
      ['NIG-2026-8712', '1829697-road.jpg'],
      ['NIG-2026-3489', 'img-1780042171614-5402.jpeg'],
      ['NIG-2026-6721', 'dc-Cover-j93k1quavvkn8ehs87qqapcpk2-20181113021831.Medi.jpeg'],
      ['NIG-2026-4401', 'damaged-broken-concrete-pavement-large-600nw-2700869151.webp'],
      ['NIG-2026-9021', 'images (1).jpeg']
    ];

    for (const [complaintId, filename] of photoData) {
      const url = `http://localhost:5001/uploads/${filename}`;
      await connection.query(
        `INSERT INTO complaint_photos (complaint_id, photo_url) VALUES (?, ?)`,
        [complaintId, url]
      );
    }
    console.log("✅ Dummy photo mappings populated.");

    // 7. Seed Assignments
    console.log("🏗️ Seeding assignments to different contractors...");
    const oneWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [mainCon] = await connection.query("SELECT id FROM users WHERE email = 'contractor@example.com'");
    const [patil] = await connection.query("SELECT id FROM users WHERE email = 'contractor2@example.com'");
    const [shinde] = await connection.query("SELECT id FROM users WHERE email = 'contractor3@example.com'");
    const [joshi] = await connection.query("SELECT id FROM users WHERE email = 'contractor4@example.com'");

    const assignments = [
      // Major Water Pipeline Leakage assigned to Main Contractor
      ['NIG-2026-3489', mainCon[0].id, 4500.00, oneWeek],
      // Loose High-Voltage Cables in progress by Amit Shinde
      ['NIG-2026-6721', shinde[0].id, 12000.00, oneWeek],
      // Overflowing Garbage resolved by Suhas Joshi
      ['NIG-2026-1102', joshi[0].id, 3200.00, oneWeek],
      // Clogged drainage assigned to Suhas Joshi
      ['NIG-2026-9021', joshi[0].id, 7500.00, oneWeek]
    ];

    for (const [complaintId, conId, budget, deadline] of assignments) {
      await connection.query(
        `INSERT INTO assignments (complaint_id, contractor_id, budget, deadline) VALUES (?, ?, ?, ?)`,
        [complaintId, conId, budget, deadline]
      );
    }
    console.log("✅ Dummy assignments seeded successfully.");

  } catch (err) {
    console.error('❌ Setup failed:', err.message);
  } finally {
    await connection.end();
  }
}

setupTestUsers();
