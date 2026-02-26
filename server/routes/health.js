export default function healthRoutes(app, { pool }) {
  app.get('/api/health', async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT SUM(cnt) AS total FROM (
          SELECT COUNT(*) AS cnt FROM ca.care_centers
          UNION ALL
          SELECT COUNT(*) AS cnt FROM mn.care_centers
        ) AS counts
      `);
      res.json({ status: 'ok', totalCenters: result.rows[0].total });
    } catch (err) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });
}
