export default function healthRoutes(app, { pool }) {
  app.get('/api/health', async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT COUNT(*) AS total FROM app.care_centers
      `);
      res.json({ status: 'ok', totalCenters: result.rows[0].total });
    } catch (err) {
      console.error('Health check failed:', err.message);
      res.status(500).json({ status: 'error', message: 'Internal server error' });
    }
  });
}
