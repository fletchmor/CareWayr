import redis from '../redis.js';

export default function workplaceRoutes(app, { GOOGLE_PLACES_API_KEY } = {}) {
  app.get('/api/workplaces', async (req, res) => {
    try {
      const { lat, lng, radius = 15 } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const cacheKey = `workplaces-v2-${lat}-${lng}-${radius}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      const radiusMeters = Math.min(parseFloat(radius) * 1609.34, 50000);

      const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json');
      url.searchParams.set('location', `${lat},${lng}`);
      url.searchParams.set('radius', Math.round(radiusMeters));
      url.searchParams.set('type', 'establishment');
      url.searchParams.set('keyword', 'office corporate headquarters');
      url.searchParams.set('key', GOOGLE_PLACES_API_KEY);

      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error(`Google Places API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        throw new Error(`Google Places API returned status: ${data.status}`);
      }

      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);

      const workplaces = (data.results || [])
        .map((place) => {
          const elLat = place.geometry?.location?.lat;
          const elLng = place.geometry?.location?.lng;
          if (!elLat || !elLng) return null;

          const dLat = (elLat - userLat) * 111;
          const dLng = (elLng - userLng) * 111 * Math.cos(userLat * Math.PI / 180);
          const distance = Math.sqrt(dLat * dLat + dLng * dLng) / 1.609;

          return {
            id: `gp-${place.place_id}`,
            name: place.name,
            type: place.types?.[0] || 'establishment',
            address: place.vicinity || 'Address not available',
            lat: elLat,
            lng: elLng,
            distance: Math.round(distance * 100) / 100,
          };
        })
        .filter((w) => w !== null && w.distance <= parseFloat(radius))
        .sort((a, b) => a.distance - b.distance);

      await redis.set(cacheKey, workplaces, { ex: 60 * 60 * 24 * 7 });
      res.json(workplaces);
    } catch (err) {
      console.error('Error fetching workplaces:', err);

      const cacheKey = `workplaces-v2-${req.query.lat}-${req.query.lng}-${req.query.radius || 15}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      res.json([]);
    }
  });
}
