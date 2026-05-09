import redis from '../redis.js';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
const SUPPORTED_STATES = ['California', 'Minnesota', 'Washington'];
const STATE_ABBR = { California: 'CA', Minnesota: 'MN', Washington: 'WA' };

function stateFromComponents(components = []) {
  const c = components.find(c => c.types.includes('administrative_area_level_1'));
  return c?.long_name ?? null;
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
      const cacheKey = `suggest-${q.toLowerCase()}`;
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(cached);

      const hasCA = /\b(ca|california)\b/i.test(q);
      const hasMN = /\b(mn|minnesota)\b/i.test(q);
      const hasWA = /\b(wa|washington)\b/i.test(q);
      const expanded = q.replace(/\bca\b/gi, 'California').replace(/\bmn\b/gi, 'Minnesota').replace(/\bwa\b/gi, 'Washington');

      let allResults;
      if (hasCA || hasMN || hasWA) {
        allResults = await googleGeocode({ address: expanded, components: 'country:US' }, googleApiKey);
      } else {
        const [caResults, mnResults, waResults] = await Promise.all([
          googleGeocode({ address: `${expanded}, California`, components: 'country:US' }, googleApiKey),
          googleGeocode({ address: `${expanded}, Minnesota`, components: 'country:US' }, googleApiKey),
          googleGeocode({ address: `${expanded}, Washington`, components: 'country:US' }, googleApiKey),
        ]);
        allResults = [...caResults, ...mnResults, ...waResults];
      }

      const seen = new Set();
      const suggestions = allResults
        .filter(r => SUPPORTED_STATES.includes(stateFromComponents(r.address_components)))
        .filter(r => {
          if (seen.has(r.formatted_address)) return false;
          seen.add(r.formatted_address);
          return true;
        })
        .slice(0, 5)
        .map(r => ({
          label: r.formatted_address,
          lat: r.geometry.location.lat,
          lng: r.geometry.location.lng,
          state: STATE_ABBR[stateFromComponents(r.address_components)],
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

      // Normalize "city,state" → "city, state" so Google parses it correctly
      const address = rawAddress.trim().replace(/,\s*/g, ', ');
      const cacheKey = address.toLowerCase();
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(cached);

      let lat, lng, formattedAddress, stateAbbr;

      const coordMatch = address.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);

      if (coordMatch) {
        const [, rawLat, rawLng] = coordMatch;
        const results = await googleGeocode({ latlng: `${rawLat},${rawLng}` }, googleApiKey);
        const result = results.find(r => SUPPORTED_STATES.includes(stateFromComponents(r.address_components)));

        if (!result) {
          return res.status(400).json({ error: 'This location is outside California, Minnesota, and Washington. We currently only support these states.' });
        }

        lat = result.geometry.location.lat;
        lng = result.geometry.location.lng;
        formattedAddress = result.formatted_address;
        stateAbbr = STATE_ABBR[stateFromComponents(result.address_components)];
      } else {
        const expanded = address
          .replace(/\bca\b/gi, 'California')
          .replace(/\bmn\b/gi, 'Minnesota')
          .replace(/\bwa\b/gi, 'Washington');

        const isZipCode = /^\d{5}$/.test(expanded.trim());
        const hasState = /\b(california|minnesota|washington)\b/i.test(expanded);

        let results;
        if (isZipCode || !hasState) {
          // For bare zip codes and bare city names, query each supported state explicitly.
          // Google can't reliably resolve ambiguous inputs without geographic context.
          const [caResults, mnResults, waResults] = await Promise.all([
            googleGeocode({ address: `${address.trim()}, California` }, googleApiKey),
            googleGeocode({ address: `${address.trim()}, Minnesota` }, googleApiKey),
            googleGeocode({ address: `${address.trim()}, Washington` }, googleApiKey),
          ]);
          results = [...caResults, ...mnResults, ...waResults];
          // Fall back to a direct query if state-scoped search returned nothing (e.g. full address already includes state)
          if (results.length === 0) {
            results = await googleGeocode({ address: expanded }, googleApiKey);
          }
        } else {
          results = await googleGeocode({ address: expanded }, googleApiKey);
        }

        let result = results.find(r => SUPPORTED_STATES.includes(stateFromComponents(r.address_components)));

        if (!result) {
          return res.status(results.length === 0 ? 404 : 400).json({
            error: results.length === 0
              ? 'Location not found. Try including a city or zip code (e.g. "San Jose, CA" or "94102").'
              : 'This location is outside California, Minnesota, and Washington. We currently only support these states.',
          });
        }

        // Reject if result is the state itself (too vague)
        if (result.types?.includes('administrative_area_level_1') && !result.types?.includes('locality')) {
          return res.status(404).json({ error: 'Location not found. Please enter a specific city, address, or zip code in California, Minnesota, or Washington.' });
        }

        lat = result.geometry.location.lat;
        lng = result.geometry.location.lng;
        formattedAddress = result.formatted_address;
        stateAbbr = STATE_ABBR[stateFromComponents(result.address_components)];
      }

      const cacheResult = { lat, lng, formattedAddress, state: stateAbbr };
      await redis.set(cacheKey, cacheResult, { ex: 2592000 });
      res.json(cacheResult);
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}
