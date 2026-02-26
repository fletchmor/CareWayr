import redis from '../redis.js'

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'CarefullyCare/1.0 (carefullycare.com)';

export default function geocodeRoutes(app) {
  app.get('/api/geocode', async (req, res) => {
    try {
      const { address } = req.query;
      if (!address) {
        return res.status(400).json({ error: 'address is required' });
      }

      const cacheKey = address.toLowerCase().trim();
      const checkCache = await redis.get(cacheKey);
      if (checkCache) {
        console.log('Cache Hit');
        return res.json(checkCache);
      }

      let lat, lng, formattedAddress;

      // Detect coordinate input (from "Use my current location" in needs-form)
      const coordMatch = address.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);

      if (coordMatch) {
        // Reverse geocoding
        const [, rawLat, rawLng] = coordMatch;
        const url = `${NOMINATIM_URL}/reverse?lat=${rawLat}&lon=${rawLng}&format=json&addressdetails=1`;
        const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

        if (!response.ok) {
          return res.status(404).json({ error: 'Location not found. Please enter a California city, address, or zip code.' });
        }

        const data = await response.json();

        if (data.error) {
          return res.status(404).json({ error: 'Location not found. Please enter a California city, address, or zip code.' });
        }

        if (data.address?.state !== 'California') {
          return res.status(400).json({ error: 'This location is outside California. We currently only support California locations.' });
        }

        lat = parseFloat(data.lat);
        lng = parseFloat(data.lon);
        formattedAddress = data.display_name;
      } else {
        // Forward geocoding — try the query as-is, then retry with ", California" appended
        const searchNominatim = async (query) => {
          const url = `${NOMINATIM_URL}/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5&countrycodes=us`;
          const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
          if (!response.ok) return [];
          return response.json();
        };

        let results = await searchNominatim(address);
        let result = results.find((r) => r.address?.state === 'California');

        // If no CA result, retry with ", California" appended (helps bare street addresses)
        if (!result) {
          const alreadyHasState = /\b(california|ca)\b/i.test(address);
          if (!alreadyHasState) {
            const retryResults = await searchNominatim(`${address}, California`);
            result = retryResults.find((r) => r.address?.state === 'California');
          }
        }

        if (!result) {
          const noResultsAtAll = results.length === 0;
          return res.status(noResultsAtAll ? 404 : 400).json({
            error: noResultsAtAll
              ? 'Location not found. Try including a city or zip code (e.g. "447 McLeod St, Livermore").'
              : 'This location is outside California. We currently only support California locations.',
          });
        }

        // Reject if result is just the state itself (too vague)
        if (result.addresstype === 'state') {
          return res.status(404).json({ error: 'Location not found. Please enter a specific California city, address, or zip code.' });
        }

        lat = parseFloat(result.lat);
        lng = parseFloat(result.lon);
        formattedAddress = result.display_name;
      }

      const cacheResult = { lat, lng, formattedAddress };
      await redis.set(cacheKey, cacheResult, { ex: 2592000 });

      res.json(cacheResult);
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
