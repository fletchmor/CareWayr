import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://carefullycare:carefullycare123@localhost:15432/carefullycare',
  ssl: process.env.PGSSLMODE === 'disable' ? false : process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
  max: 3,                      // keep connection count low to reduce Neon compute hours
  idleTimeoutMillis: 5000,     // release idle clients quickly
  connectionTimeoutMillis: 5000,
});

// Prevent idle client disconnects from crashing the process
pool.on('error', (err) => {
  console.error('Idle pg client error:', err.message);
});

export default pool;
