import redis from '../redis.js';
import { SUPPORTED_STATES, NAME_TO_CODE } from '../states.js';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

function stateCodeFromComponents(components = []) {
  const c = components.find(c => c.types.includes('administrative_area_level_1'));
  return c ? NAME_TO_CODE[c.long_name] ?? null : null;
}

async function googleGeocode(params, apiKey) {
  const url = new URL(GEOCODE_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', apiKey);
  const res = await fetch(url.toString());
  if (!res.ok) return [];
  const data = await res.json();
  return data.status === 'OK' ? data.results : [];
}

export default function geocodeRoutes(app, { googleApiKey }) {
  app.get('/api/geocode/suggest', async (req, res) => {
    try {
      const { q: rawQ } = req.query;
      if (!rawQ || rawQ.trim().length < 2) return res.json([]);

      const q = rawQ.trim().replace(/,\s*/g, ', ');
      const cacheKey = `suggest:v2:${q.toLowerCase()}`;
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(cached);

      const results = await googleGeocode({ address: q, components: 'country:US' }, googleApiKey);

      const seen = new Set();
      const suggestions = results
        .map(r => ({ r, code: stateCodeFromComponents(r.address_components) }))
        .filter(({ code }) => code && SUPPORTED_STATES.has(code))
        .filter(({ r }) => {
          if (seen.has(r.formatted_address)) return false;
          seen.add(r.formatted_address);
          return true;
        })
        .slice(0, 5)
        .map(({ r, code }) => ({
          label: r.formatted_address,
          lat: r.geometry.location.lat,
          lng: r.geometry.location.lng,
          state: code,
        }));

      await redis.set(cacheKey, suggestions, { ex: 60 * 60 });
      res.json(suggestions);
    } catch {
      res.json([]);
    }
  });

  app.get('/api/geocode', async (req, res) => {
    try {
      const { address: rawAddress } = req.query;
      if (!rawAddress) return res.status(400).json({ error: 'address is required' });

      const address = rawAddress.trim().replace(/,\s*/g, ', ');
      const cacheKey = `geocode:v2:${address.toLowerCase()}`;
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(cached);

      const coordMatch = address.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);

      let results;
      if (coordMatch) {
        const [, rawLat, rawLng] = coordMatch;
        results = await googleGeocode({ latlng: `${rawLat},${rawLng}` }, googleApiKey);
      } else {
        results = await googleGeocode({ address, components: 'country:US' }, googleApiKey);
      }

      const match = results
        .map(r => ({ r, code: stateCodeFromComponents(r.address_components) }))
        .find(({ code }) => code && SUPPORTED_STATES.has(code));

      if (!match) {
        return res.status(results.length === 0 ? 404 : 400).json({
          error: results.length === 0
            ? 'Location not found. Try including a city or zip code (e.g. "Austin, TX" or "78701").'
            : 'This location is outside the United States or not in an area we currently support.',
        });
      }

      // Reject results that are just a whole state (too vague)
      if (match.r.types?.includes('administrative_area_level_1') && !match.r.types?.includes('locality')) {
        return res.status(404).json({ error: 'Location not found. Please enter a specific city, address, or zip code.' });
      }

      const cacheResult = {
        lat: match.r.geometry.location.lat,
        lng: match.r.geometry.location.lng,
        formattedAddress: match.r.formatted_address,
        state: match.code,
      };
      await redis.set(cacheKey, cacheResult, { ex: 2592000 });
      res.json(cacheResult);
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}
