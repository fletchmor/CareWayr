import redis from '../redis.js';

export default function workplaceRoutes(app) {
  app.get('/api/workplaces', async (req, res) => {
    try {
      const { lat, lng, radius = 15 } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      const cacheKey = `workplaces-${lat}-${lng}-${radius}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      const radiusMeters = parseFloat(radius) * 1609.34;

      const overpassQuery = `
        [out:json][timeout:30];
        (
          node["office"](around:${radiusMeters},${lat},${lng});
          way["office"](around:${radiusMeters},${lat},${lng});
          node["building"="office"](around:${radiusMeters},${lat},${lng});
          way["building"="office"](around:${radiusMeters},${lat},${lng});
          node["building"="commercial"](around:${radiusMeters},${lat},${lng});
          way["building"="commercial"](around:${radiusMeters},${lat},${lng});
        );
        out center 300;
      `;

      const OVERPASS_ENDPOINTS = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
      ];

      let response;
      for (const endpoint of OVERPASS_ENDPOINTS) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);
        try {
          response = await fetch(endpoint, {
            method: 'POST',
            body: `data=${encodeURIComponent(overpassQuery)}`,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (response.ok) break;
        } catch {
          clearTimeout(timeoutId);
        }
      }

      if (!response?.ok) {
        throw new Error('All Overpass endpoints failed');
      }

      const data = await response.json();

      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);

      const workplaces = data.elements
        .map((element) => {
          const elLat = element.lat || element.center?.lat;
          const elLng = element.lon || element.center?.lon;
          if (!elLat || !elLng) return null;

          const dLat = (elLat - userLat) * 111;
          const dLng = (elLng - userLng) * 111 * Math.cos(userLat * Math.PI / 180);
          const distance = Math.sqrt(dLat * dLat + dLng * dLng) / 1.609;

          return {
            id: `osm-${element.id}`,
            name: element.tags?.name || element.tags?.office || 'Office Building',
            type: element.tags?.office || element.tags?.building || 'office',
            address: [
              element.tags?.['addr:housenumber'],
              element.tags?.['addr:street'],
              element.tags?.['addr:city'],
            ].filter(Boolean).join(' ') || 'Address not available',
            lat: elLat,
            lng: elLng,
            distance: Math.round(distance * 100) / 100,
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance);

      await redis.set(cacheKey, workplaces, { ex: 60 * 60 * 24 });
      res.json(workplaces);
    } catch (err) {
      console.error('Error fetching workplaces:', err);

      const cacheKey = `workplaces-${req.query.lat}-${req.query.lng}-${req.query.radius || 15}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      // Degrade gracefully — return empty array so the client doesn't retry
      res.json([]);
    }
  });
}
