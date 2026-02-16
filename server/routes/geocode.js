export default function geocodeRoutes(app, { GOOGLE_PLACES_API_KEY }) {
  app.get('/api/geocode', async (req, res) => {
    try {
      const { address } = req.query;
      if (!address) {
        return res.status(400).json({ error: 'address is required' });
      }
      if (!GOOGLE_PLACES_API_KEY) {
        return res.status(500).json({ error: 'Google API key not configured' });
      }

      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&components=administrative_area:CA|country:US&key=${GOOGLE_PLACES_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' || !data.results?.length) {
        return res.status(404).json({ error: 'Location not found. Please enter a California city, address, or zip code.' });
      }

      const result = data.results[0];

      // Verify the result is actually in California
      const isInCalifornia = result.address_components?.some(
        (c) => c.types.includes('administrative_area_level_1') && c.short_name === 'CA'
      );
      if (!isInCalifornia) {
        return res.status(400).json({ error: 'This location is outside California. We currently only support California locations.' });
      }

      // Reject results that are just the state itself (too vague)
      const resultTypes = result.types || [];
      const isTooVague = resultTypes.includes('administrative_area_level_1') && !resultTypes.includes('locality') && !resultTypes.includes('postal_code') && !resultTypes.includes('sublocality');
      if (isTooVague) {
        return res.status(404).json({ error: 'Location not found. Please enter a specific California city, address, or zip code.' });
      }

      res.json({
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
        formattedAddress: result.formatted_address,
      });
    } catch (err) {
      console.error('Geocode error:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
