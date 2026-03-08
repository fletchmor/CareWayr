export default function workplaceRoutes(app, { pool }) {
  app.get('/api/workplaces', async (req, res) => {
    try {
      const { lat, lng, radius = 15 } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const radiusMiles = parseFloat(radius);

      const result = await pool.query(
        `SELECT
           id,
           name,
           category,
           address,
           lat,
           lng,
           ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography) / 1609.34 AS distance_miles
         FROM ca.workplaces
         WHERE ST_DWithin(
           geom::geography,
           ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
           $3 * 1609.34
         )
         ORDER BY distance_miles
         LIMIT 150`,
        [parseFloat(lat), parseFloat(lng), radiusMiles]
      );

      const workplaces = result.rows.map(row => ({
        id: row.id,
        name: row.name,
        type: formatCategory(row.category),
        address: row.address || 'Address not available',
        lat: row.lat,
        lng: row.lng,
        distance: Math.round(row.distance_miles * 100) / 100,
      }));

      res.json(workplaces);
    } catch (err) {
      console.error('Error fetching workplaces:', err);
      res.status(500).json({ error: err.message });
    }
  });
}

function formatCategory(category) {
  if (!category) return 'business';
  return category.replace(/_/g, ' ');
}
