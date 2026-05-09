import redis from '../redis.js'

// OSRM expects coordinates as lng,lat (note: reversed from our lat,lng convention)
function osrmCoord(lat, lng) {
  return `${lng},${lat}`;
}

function formatDuration(seconds) {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remaining = mins % 60;
  return remaining > 0 ? `${hours} hr ${remaining} min` : `${hours} hr`;
}

function formatDistance(meters) {
  const miles = meters / 1609.34;
  return `${miles.toFixed(1)} mi`;
}

export default function distanceRoutes(app) {
  app.get('/api/distance', async (req, res) => {
    try {
      const { originLat, originLng, destLat, destLng } = req.query;
      if (!originLat || !originLng || !destLat || !destLng) {
        return res.status(400).json({ error: 'originLat, originLng, destLat, destLng are required' });
      }

      const r = (n) => parseFloat(parseFloat(n).toFixed(4));
      const cacheKey = `${r(originLat)}-${r(originLng)}-${r(destLat)}-${r(destLng)}`;
      const checkCache = await redis.get(cacheKey);
      if (checkCache) {
        return res.json(checkCache);
      }

      const coords = `${osrmCoord(originLat, originLng)};${osrmCoord(destLat, destLng)}`;

      // router.project-osrm.org for driving (polyline needed)
      // routing.openstreetmap.de for walking (no polyline needed)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const [driveRes, walkRes] = await Promise.allSettled([
        fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=polyline`, { signal: controller.signal }),
        fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coords}?overview=false`, { signal: controller.signal }),
      ]);

      clearTimeout(timeoutId);

      const driveData = driveRes.status === 'fulfilled' && driveRes.value.ok
        ? await driveRes.value.json().catch(() => null)
        : null;
      const walkData = walkRes.status === 'fulfilled' && walkRes.value.ok
        ? await walkRes.value.json().catch(() => null)
        : null;

      const driveRoute = driveData?.routes?.[0];
      const walkRoute = walkData?.routes?.[0];

      const result = {
        driving: driveRoute ? {
          duration: formatDuration(driveRoute.duration),
          distance: formatDistance(driveRoute.distance),
        } : null,
        walking: walkRoute ? {
          duration: formatDuration(walkRoute.duration),
          distance: formatDistance(walkRoute.distance),
        } : null,
        routePolyline: driveRoute?.geometry || null,
      };

      await redis.set(cacheKey, result, { ex: 86400 });

      res.json(result);
    } catch (err) {
      console.error('Distance error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}
