import redis from '../redis.js'

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'CarefullyCare/1.0 (carefullycare.com)';

const SUPPORTED_STATES = ['California', 'Minnesota'];
const STATE_ABBR = { California: 'CA', Minnesota: 'MN' };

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

      let lat, lng, formattedAddress, stateAbbr;

      // Detect coordinate input (from "Use my current location" in needs-form)
      const coordMatch = address.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);

      if (coordMatch) {
        // Reverse geocoding
        const [, rawLat, rawLng] = coordMatch;
        const url = `${NOMINATIM_URL}/reverse?lat=${rawLat}&lon=${rawLng}&format=json&addressdetails=1`;
        const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

        if (!response.ok) {
          return res.status(404).json({ error: 'Location not found. Please enter a California or Minnesota city, address, or zip code.' });
        }

        const data = await response.json();

        if (data.error) {
          return res.status(404).json({ error: 'Location not found. Please enter a California or Minnesota city, address, or zip code.' });
        }

        if (!SUPPORTED_STATES.includes(data.address?.state)) {
          return res.status(400).json({ error: 'This location is outside California and Minnesota. We currently only support California and Minnesota locations.' });
        }

        lat = parseFloat(data.lat);
        lng = parseFloat(data.lon);
        formattedAddress = data.display_name;
        stateAbbr = STATE_ABBR[data.address.state];
      } else {
        // Forward geocoding — try the query as-is, then retry with state names appended
        const searchNominatim = async (query) => {
          const url = `${NOMINATIM_URL}/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=10&countrycodes=us`;
          const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
          if (!response.ok) return [];
          return response.json();
        };

        // Structured search is more reliable for city-only queries (avoids same-name cities in other states)
        const searchNominatimStructured = async (city, state) => {
          const url = `${NOMINATIM_URL}/search?city=${encodeURIComponent(city)}&state=${encodeURIComponent(state)}&format=json&addressdetails=1&limit=5&countrycodes=us`;
          const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
          if (!response.ok) return [];
          return response.json();
        };

        let results = await searchNominatim(address);
        let result = results.find((r) => SUPPORTED_STATES.includes(r.address?.state));

        // If no supported-state result, retry with state names — run CA and MN in parallel
        if (!result) {
          const alreadyHasState = /\b(california|ca|minnesota|mn)\b/i.test(address);
          if (!alreadyHasState) {
            // Run both free-text and structured searches in parallel for speed and reliability
            const [caFreeResults, mnFreeResults, caStructuredResults, mnStructuredResults] = await Promise.all([
              searchNominatim(`${address}, California`),
              searchNominatim(`${address}, Minnesota`),
              searchNominatimStructured(address, 'California'),
              searchNominatimStructured(address, 'Minnesota'),
            ]);

            result =
              caFreeResults.find((r) => r.address?.state === 'California') ||
              caStructuredResults.find((r) => r.address?.state === 'California') ||
              mnFreeResults.find((r) => r.address?.state === 'Minnesota') ||
              mnStructuredResults.find((r) => r.address?.state === 'Minnesota');
          }
        }

        if (!result) {
          const noResultsAtAll = results.length === 0;
          return res.status(noResultsAtAll ? 404 : 400).json({
            error: noResultsAtAll
              ? 'Location not found. Try including a city or zip code (e.g. "San Jose, CA" or "94102").'
              : 'This location is outside California and Minnesota. We currently only support California and Minnesota locations.',
          });
        }

        // Reject if result is just the state itself (too vague)
        if (result.addresstype === 'state') {
          return res.status(404).json({ error: 'Location not found. Please enter a specific city, address, or zip code in California or Minnesota.' });
        }

        // If result is a postcode, re-search for the town center for a more accurate pin
        if (result.addresstype === 'postcode') {
          const city = result.address?.city || result.address?.town || result.address?.village;
          const state = result.address?.state;
          if (city && state) {
            const cityResults = await searchNominatim(`${city}, ${state}`);
            const cityResult = cityResults.find(r =>
              (r.addresstype === 'city' || r.addresstype === 'town' || r.addresstype === 'village' || r.class === 'place') &&
              SUPPORTED_STATES.includes(r.address?.state)
            );
            if (cityResult) {
              result = cityResult;
            }
          }
        }

        lat = parseFloat(result.lat);
        lng = parseFloat(result.lon);
        formattedAddress = result.display_name;
        stateAbbr = STATE_ABBR[result.address?.state] || result.address?.state;
      }

      const cacheResult = { lat, lng, formattedAddress, state: stateAbbr };
      await redis.set(cacheKey, cacheResult, { ex: 2592000 });

      res.json(cacheResult);
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
