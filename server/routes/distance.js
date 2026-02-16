export default function distanceRoutes(app, { GOOGLE_PLACES_API_KEY }) {
  app.get('/api/distance', async (req, res) => {
    try {
      const { originLat, originLng, destLat, destLng } = req.query;
      if (!originLat || !originLng || !destLat || !destLng) {
        return res.status(400).json({ error: 'originLat, originLng, destLat, destLng are required' });
      }
      if (!GOOGLE_PLACES_API_KEY) {
        return res.status(500).json({ error: 'Google API key not configured' });
      }

      const origin = `${originLat},${originLng}`;
      const dest = `${destLat},${destLng}`;

      // Use Directions API for driving (gives route polyline + duration in one call)
      // Use Distance Matrix for walking (no polyline needed)
      const [dirRes, walkRes] = await Promise.all([
        fetch(`https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${dest}&mode=driving&key=${GOOGLE_PLACES_API_KEY}`),
        fetch(`https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origin}&destinations=${dest}&mode=walking&key=${GOOGLE_PLACES_API_KEY}`),
      ]);

      const [dirData, walkData] = await Promise.all([dirRes.json(), walkRes.json()]);

      const route = dirData.routes?.[0];
      const leg = route?.legs?.[0];
      const walk = walkData.rows?.[0]?.elements?.[0];

      res.json({
        driving: leg ? { duration: leg.duration.text, distance: leg.distance.text } : null,
        walking: walk?.status === 'OK' ? { duration: walk.duration.text, distance: walk.distance.text } : null,
        routePolyline: route?.overview_polyline?.points || null,
      });
    } catch (err) {
      console.error('Distance error:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
