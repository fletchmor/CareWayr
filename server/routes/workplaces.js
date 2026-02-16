import { calculateDistance } from '../utils.js';

// Cache for workplace data (persists for server lifetime)
const workplaceCache = new Map();
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

export default function workplaceRoutes(app) {
  app.get('/api/workplaces', async (req, res) => {
    try {
      const { lat, lng, radius = 15 } = req.query;

      if (!lat || !lng) {
        return res.status(400).json({ error: 'lat and lng are required' });
      }

      // Check cache first
      const cacheKey = `${lat}-${lng}-${radius}`;
      const cached = workplaceCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        console.log('Returning cached workplaces');
        return res.json(cached.data);
      }

      const radiusMeters = parseFloat(radius) * 1609.34; // miles to meters

      // Overpass API query for offices and commercial buildings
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
        out center 100;
      `;

      console.log('Fetching workplaces from Overpass API...');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: `data=${encodeURIComponent(overpassQuery)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error('Failed to fetch from Overpass API');
      }

      const data = await response.json();

      // Transform OSM data to our format
      const workplaces = data.elements
        .map((element) => {
          const elLat = element.lat || element.center?.lat;
          const elLng = element.lon || element.center?.lon;

          if (!elLat || !elLng) return null;

          const distance = calculateDistance(parseFloat(lat), parseFloat(lng), elLat, elLng);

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

      // Cache the results
      workplaceCache.set(cacheKey, {
        data: workplaces,
        timestamp: Date.now(),
      });
      console.log(`Cached ${workplaces.length} workplaces`);

      res.json(workplaces);
    } catch (err) {
      console.error('Error fetching workplaces:', err);

      // Return cached data if available, even if expired
      const cacheKey = `${req.query.lat}-${req.query.lng}-${req.query.radius || 15}`;
      const cached = workplaceCache.get(cacheKey);
      if (cached) {
        console.log('Returning stale cache due to error');
        return res.json(cached.data);
      }

      res.status(500).json({ error: err.message });
    }
  });
}
