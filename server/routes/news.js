// Cache for news searches
const newsCache = new Map();
const NEWS_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// NewsAPI configuration
const NEWSAPI_URL = 'https://newsapi.org/v2/everything';

// Negative news keywords for filtering
const NEGATIVE_KEYWORDS = [
  'abuse', 'neglect', 'assault', 'investigation', 'lawsuit',
  'arrested', 'charged', 'violation', 'injury', 'death',
  'allegations', 'accused', 'closed', 'revoked', 'incident',
  'unsafe', 'danger', 'warning', 'complaint', 'cited'
];

// Childcare-related terms - article MUST contain at least one
const CHILDCARE_TERMS = [
  'daycare', 'day care', 'childcare', 'child care', 'preschool', 'pre-school',
  'nursery', 'toddler', 'infant', 'kindergarten', 'early childhood',
  'child development', 'learning center', 'kids center', 'children center',
  'babysitter', 'nanny', 'caregiver', 'child welfare', 'foster'
];

// California locations for filtering
const CA_LOCATIONS = [
  'california', 'alameda', 'oakland', 'berkeley', 'fremont', 'hayward', 'livermore',
  'san francisco', 'san jose', 'san diego', 'los angeles', 'sacramento',
  'bay area', 'east bay', 'south bay', 'peninsula', 'silicon valley',
  'fresno', 'bakersfield', 'riverside', 'anaheim', 'long beach', 'pasadena',
  'santa clara', 'sunnyvale', 'palo alto', 'mountain view', 'redwood city'
];

// Minnesota locations for filtering
const MN_LOCATIONS = [
  'minnesota', 'minneapolis', 'saint paul', 'st. paul', 'st paul',
  'duluth', 'rochester', 'bloomington', 'plymouth', 'brooklyn park',
  'maple grove', 'twin cities', 'eden prairie', 'coon rapids', 'burnsville',
  'eagan', 'blaine', 'lakeville', 'woodbury', 'apple valley'
];

// Combined state locations
const ALL_STATE_LOCATIONS = [...CA_LOCATIONS, ...MN_LOCATIONS];

// Terms that indicate article is NOT about a specific daycare incident (exclude these)
// Keep only terms that are unambiguously unrelated to incidents
const EXCLUDE_TERMS = [
  // Business/finance jargon
  'stock', 'shares', 'investor', 'earnings', 'quarterly',
  // Pure politics (can't overlap with incident reporting)
  'election', 'campaign', 'senate', 'congress', 'republican', 'democrat', 'biden', 'trump',
  // Policy debates (clearly not specific incidents)
  'subsidies', 'legislation', 'bill passes', 'proposed bill', 'tax credit',
  'affordable childcare', 'childcare crisis', 'childcare shortage',
  // Entertainment
  'movie', 'album', 'concert', 'celebrity', 'netflix', 'streaming',
  'sports', 'playoff', 'championship',
  // Food
  'recipe', 'restaurant', 'dining',
  // General parenting advice (not incidents)
  'tips for parents', 'how to choose', 'what to look for', 'parenting advice',
];

// Helper to normalize title for deduplication
function normalizeTitle(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Helper to check if two titles are similar
function areTitlesSimilar(title1, title2) {
  const norm1 = normalizeTitle(title1);
  const norm2 = normalizeTitle(title2);
  if (norm1 === norm2) return true;

  const words1 = norm1.split(' ').filter(w => w.length > 3);
  const words2 = norm2.split(' ').filter(w => w.length > 3);
  if (words1.length === 0 || words2.length === 0) return false;

  const commonWords = words1.filter(w => words2.includes(w));
  const overlapRatio = commonWords.length / Math.min(words1.length, words2.length);
  return overlapRatio >= 0.8;
}

export default function newsRoutes(app, { NEWSAPI_KEY } = {}) {
  app.get('/api/news/search', async (req, res) => {
    try {
      const { query, daycare } = req.query;

      if (!NEWSAPI_KEY) {
        return res.status(500).json({ error: 'News search is not configured' });
      }

      if (!query && !daycare) {
        return res.status(400).json({ error: 'query or daycare name is required' });
      }

      const searchTerm = query || daycare;
      const cacheKey = `news-${searchTerm.toLowerCase().trim()}`;

      // Check cache
      const cached = newsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < NEWS_CACHE_DURATION) {
        console.log(`Returning cached news for: ${searchTerm}`);
        return res.json(cached.data);
      }

      console.log(`Searching NewsAPI for: "${searchTerm}"`);

      const negativeQuery = NEGATIVE_KEYWORDS.join(' OR ');
      const searchQuery = `"${searchTerm}" AND (${negativeQuery})`;
      const searchLower = searchTerm.toLowerCase();

      const url = new URL(NEWSAPI_URL);
      url.searchParams.set('q', searchQuery);
      url.searchParams.set('apiKey', NEWSAPI_KEY);
      url.searchParams.set('language', 'en');
      url.searchParams.set('sortBy', 'publishedAt');
      url.searchParams.set('pageSize', '100');

      // Set date range - go back as far as API allows (free tier = 30 days)
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - 30);
      url.searchParams.set('from', fromDate.toISOString().split('T')[0]);

      console.log(`NewsAPI query: ${searchQuery}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url.toString(), {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('NewsAPI error:', errorData);
        throw new Error(errorData.message || `NewsAPI error: ${response.status}`);
      }

      const data = await response.json();
      console.log(`NewsAPI returned ${data.articles?.length || 0} raw articles`);

      if (data.articles?.length > 0) {
        console.log('Sample titles:', data.articles.slice(0, 3).map(a => a.title?.substring(0, 60)));
      }

      // Process and filter articles
      const articles = (data.articles || [])
        .filter(article => article.title && article.title !== '[Removed]')
        .map(article => {
          const titleLower = (article.title || '').toLowerCase();
          const descLower = (article.description || '').toLowerCase();
          const contentLower = titleLower + ' ' + descLower;

          const childcareTermsFound = CHILDCARE_TERMS.filter(term => contentLower.includes(term));
          const hasChildcareTerm = childcareTermsFound.length > 0;
          const hasCaliforniaLocation = ALL_STATE_LOCATIONS.some(loc => contentLower.includes(loc));
          const hasExcludeTerm = EXCLUDE_TERMS.some(term => contentLower.includes(term));
          const keywordsFound = NEGATIVE_KEYWORDS.filter(kw => contentLower.includes(kw));

          // Calculate relevance score
          let relevanceScore = keywordsFound.length;
          relevanceScore += childcareTermsFound.length * 2;
          if (hasCaliforniaLocation) { // reused for all supported states
            relevanceScore += 5;
          }
          if (titleLower.includes('daycare') || titleLower.includes('childcare') || titleLower.includes('preschool')) {
            relevanceScore += 3;
          }
          if (titleLower.includes('arrested') || titleLower.includes('charged') || titleLower.includes('abuse') || titleLower.includes('neglect')) {
            relevanceScore += 4;
          }

          return {
            title: article.title,
            description: article.description,
            url: article.url,
            source: article.source?.name || 'Unknown',
            date: article.publishedAt ? article.publishedAt.split('T')[0] : null,
            imageUrl: article.urlToImage,
            keywordsFound,
            relevanceScore,
            hasChildcareTerm,
            hasCaliforniaLocation,
            hasExcludeTerm,
          };
        })
        .filter(article => {
          const titleLower = (article.title || '').toLowerCase();
          const descLower = (article.description || '').toLowerCase();
          const contentLower = titleLower + ' ' + descLower;

          const searchWords = searchLower.split(' ').filter(w => w.length > 2);
          const hasExactMatch = contentLower.includes(searchLower);
          const hasMostWords = searchWords.length > 0 &&
            searchWords.filter(word => contentLower.includes(word)).length >= Math.ceil(searchWords.length * 0.7);
          const mentionsDaycare = hasExactMatch || hasMostWords;

          if (!mentionsDaycare) {
            console.log(`Filtered (doesn't mention daycare): ${article.title?.substring(0, 50)}...`);
            return false;
          }
          if (article.keywordsFound.length === 0) {
            console.log(`Filtered (no negative keywords): ${article.title?.substring(0, 50)}...`);
            return false;
          }
          if (article.hasExcludeTerm) {
            console.log(`Filtered (excluded topic): ${article.title?.substring(0, 50)}...`);
            return false;
          }
          return true;
        })
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .filter((article, index, self) => {
          return !self.slice(0, index).some(earlier => areTitlesSimilar(earlier.title, article.title));
        })
        .map(({ hasChildcareTerm, hasCaliforniaLocation, hasExcludeTerm, ...article }) => article)
        .slice(0, 15);

      const result = {
        query: searchTerm,
        totalResults: articles.length,
        articles,
        searchedAt: new Date().toISOString(),
        note: articles.length === 0 ? 'No negative news found about this center in the last 30 days.' : undefined,
      };

      // Cache results
      newsCache.set(cacheKey, {
        data: result,
        timestamp: Date.now(),
      });

      console.log(`Found ${articles.length} relevant news articles for: ${searchTerm}`);
      res.json(result);
    } catch (err) {
      console.error('Error searching news:', err);

      if (err.name === 'AbortError') {
        return res.json({
          query: req.query.query || req.query.daycare,
          totalResults: 0,
          articles: [],
          error: 'Search timed out',
          searchedAt: new Date().toISOString(),
        });
      }

      res.status(500).json({ error: err.message });
    }
  });
}
