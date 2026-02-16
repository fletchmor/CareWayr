export default function healthRoutes(app, { pool }) {
  app.get('/api/health', async (req, res) => {
    try {
      const result = await pool.query('SELECT COUNT(*) FROM ca.care_centers');
      res.json({ status: 'ok', totalCenters: result.rows[0].count });
    } catch (err) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });
}
