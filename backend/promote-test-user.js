const mysql = require('mysql2/promise');
require('dotenv').config({path: './backend/.env'});

async function promote() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'nigraani_db'
  });

  try {
    const [result] = await connection.query(
      "UPDATE users SET role = 'admin' WHERE email = 'test@example.com'"
    );
    console.log(`✅ SUCCESS: Role updated for test@example.com (Affected: ${result.affectedRows})`);
  } catch (err) {
    console.error('❌ FAILED:', err.message);
  } finally {
    await connection.end();
  }
}

promote();
