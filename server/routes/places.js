import redis from '../redis.js'

export default function placesRoutes(app, { GOOGLE_PLACES_API_KEY }) {
  // Find a place and get its place_id
  app.get('/api/places/find', async (req, res) => {
    try {
      const { name, city, state = 'CA' } = req.query;

      if (!name || !city) {
        return res.status(400).json({ error: 'name and city are required' });
      }

      if (!GOOGLE_PLACES_API_KEY) {
        return res.status(500).json({ error: 'Google Places API key not configured' });
      }

      const cacheKey = `${name}-${city}-${state}`
      const checkCache = await redis.get(cacheKey)
      if (checkCache) {
        console.log("Cache Hit")
        return res.json(checkCache)
      }

      const searchQuery = encodeURIComponent(`${name} ${city} ${state}`);
      const url = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${searchQuery}&inputtype=textquery&fields=place_id,name,formatted_address&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        return res.status(500).json({ error: `Google API error: ${data.status}` });
      }

      const result = {
        results: data.candidates || [],
        status: data.status
      }

      await redis.set(cacheKey, result, { ex:2592000 })

      res.json(
        result
      );
    } catch (err) {
      console.error('Error finding place:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Get place details (hours) from Google Places API
  app.get('/api/places/details', async (req, res) => {
    try {
      const { place_id } = req.query;

      if (!place_id) {
        return res.status(400).json({ error: "place_id required" });
      }

      const cacheKey = place_id
      const checkCache = await redis.get(cacheKey)
      if (checkCache) {
        console.log("Cache Hit")
        return res.json(checkCache)
      }

      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place_id}&fields=opening_hours&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      const result = {
        hours: data.result?.opening_hours?.weekday_text || null
      }

      await redis.set(cacheKey, result, { ex: 2592000 })

      res.json(
        result
      );
    } catch (err) {
      console.error('Error getting place details:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
