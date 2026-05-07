export default function healthRoutes(app, { pool }) {
  app.get('/api/health', async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          (SELECT COUNT(*) FROM ca.care_centers) +
          (SELECT COUNT(*) FROM mn.care_centers) AS total
      `);
      res.json({ status: 'ok', totalCenters: result.rows[0].total });
    } catch (err) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });
}
