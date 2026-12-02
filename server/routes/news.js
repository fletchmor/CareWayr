import https from 'https';

const GOOGLE_NEWS_RSS = 'https://news.google.com/rss/search';
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
const newsCache = new Map();

const NEGATIVE_KEYWORDS = [
  'abuse', 'neglect', 'assault', 'investigation', 'lawsuit',
  'arrested', 'charged', 'violation', 'injury', 'death',
  'allegations', 'accused', 'closed', 'revoked', 'incident',
  'unsafe', 'complaint', 'cited', 'criminal', 'sentenced',
  'convicted', 'guilty', 'indicted', 'suspended', 'fired',
];

const CHILDCARE_TERMS = [
  'daycare', 'day care', 'childcare', 'child care', 'preschool', 'pre-school',
  'nursery', 'kindergarten', 'early childhood', 'child development',
  'learning center', 'kids center', 'children', 'caregiver',
];

const EXCLUDE_TERMS = [
  'stock', 'shares', 'investor', 'earnings', 'quarterly',
  'election', 'campaign', 'senate', 'congress',
  'movie', 'album', 'concert', 'celebrity', 'netflix', 'streaming',
  'recipe', 'restaurant',
];

function buildQuery(searchTerm) {
  const incidentTerms = [
    'abuse', 'neglect', 'investigation', 'arrested',
    'lawsuit', 'violation', 'death', 'complaint', 'revoked', 'charged',
  ].join(' OR ');
  return `${searchTerm} (${incidentTerms}) (daycare OR childcare OR preschool)`;
}

// Parse RSS XML without external dependencies
function parseRSS(xml) {
  const items = [];
  let pos = 0;

  while (true) {
    const s = xml.indexOf('<item>', pos);
    if (s === -1) break;
    const e = xml.indexOf('</item>', s);
    if (e === -1) break;
    const block = xml.slice(s + 6, e);
    pos = e + 7;

    const title = getField(block, 'title');
    const link = getField(block, 'link') || getField(block, 'guid');
    const pubDate = getField(block, 'pubDate');
    const source = getSourceName(block) || sourceFromTitle(title);
    const rawDesc = getField(block, 'description');
    const description = rawDesc ? htmlToText(rawDesc).slice(0, 300) : '';

    if (title && link) {
      items.push({
        title: cleanTitle(title),
        url: link,
        source,
        date: parseDate(pubDate),
        description,
      });
    }
  }

  return items;
}

function getField(block, tag) {
  const cd = block.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]>`, 'i'));
  if (cd) return cd[1].trim();
  const pl = block.match(new RegExp(`<${tag}[^>]*>([^<]*)<\\/${tag}>`, 'i'));
  return pl ? decodeEntities(pl[1].trim()) : '';
}

function getSourceName(block) {
  const m = block.match(/<source[^>]*>([^<]*)<\/source>/i);
  return m ? m[1].trim() : '';
}

function htmlToText(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function decodeEntities(str) {
  return str
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}

function cleanTitle(title) {
  // Google appends " - Source Name" to RSS titles
  const clean = title.replace(/\s*-\s*[^-]+$/, '').trim();
  return clean || title;
}

function sourceFromTitle(title) {
  const m = title.match(/\s*-\s*([^-]+)$/);
  return m ? m[1].trim() : 'Unknown';
}

function parseDate(str) {
  if (!str) return null;
  try {
    return new Date(str).toISOString().split('T')[0];
  } catch {
    return null;
  }
}

function normalizeTitle(title) {
  return title.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function areTitlesSimilar(t1, t2) {
  const n1 = normalizeTitle(t1);
  const n2 = normalizeTitle(t2);
  if (n1 === n2) return true;
  const w1 = n1.split(' ').filter(w => w.length > 3);
  const w2 = n2.split(' ').filter(w => w.length > 3);
  if (!w1.length || !w2.length) return false;
  const common = w1.filter(w => w2.includes(w));
  return common.length / Math.min(w1.length, w2.length) >= 0.8;
}

function httpsGet(url, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CareWayr/1.0; +https://carewayr.com)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
      },
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // Follow one redirect
        httpsGet(res.headers.location, timeoutMs).then(resolve, reject);
        res.resume();
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`Google News RSS error: ${res.statusCode}`));
        res.resume();
        return;
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      res.on('error', reject);
    });
    req.setTimeout(timeoutMs, () => { req.destroy(new Error('AbortError')); });
    req.on('error', reject);
  });
}

export default function newsRoutes(app, _deps = {}) {
  app.get('/api/news/search', async (req, res) => {
    try {
      const searchTerm = ((req.query.query || req.query.daycare) || '').trim();

      if (!searchTerm) {
        return res.status(400).json({ error: 'query or daycare name is required' });
      }

      const cacheKey = `gnews-${searchTerm.toLowerCase()}`;
      const cached = newsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return res.json(cached.data);
      }

      const q = buildQuery(searchTerm);
      const url = new URL(GOOGLE_NEWS_RSS);
      url.searchParams.set('q', q);
      url.searchParams.set('hl', 'en-US');
      url.searchParams.set('gl', 'US');
      url.searchParams.set('ceid', 'US:en');

      const xml = await httpsGet(url.toString(), 15000);
      const rawItems = parseRSS(xml);

      const searchLower = searchTerm.toLowerCase();
      // Words > 4 chars are the meaningful identifiers (skip short filler words)
      const significantWords = searchLower.split(/\s+/).filter(w => w.length > 4);

      const articles = rawItems
        .map(item => {
          const titleLower = item.title.toLowerCase();
          const contentLower = `${titleLower} ${item.description.toLowerCase()}`;

          const keywordsFound = NEGATIVE_KEYWORDS.filter(kw => contentLower.includes(kw));
          const childcareTermsFound = CHILDCARE_TERMS.filter(t => contentLower.includes(t));
          const hasExcludeTerm = EXCLUDE_TERMS.some(t => contentLower.includes(t));
          // Google pre-filtered by the search query, but require at least 2 significant words
          // to match so we don't return generic local-area articles that aren't facility-specific
          const wordMatches = significantWords.filter(w => contentLower.includes(w)).length;
          const minMatches = Math.min(2, significantWords.length);
          const hasRelevantWord = significantWords.length === 0 || wordMatches >= minMatches;

          let relevanceScore = keywordsFound.length + childcareTermsFound.length * 2 + wordMatches;
          if (
            titleLower.includes('arrested') ||
            titleLower.includes('abuse') ||
            titleLower.includes('neglect')
          )
            relevanceScore += 4;
          if (CHILDCARE_TERMS.some(t => titleLower.includes(t))) relevanceScore += 3;

          return { ...item, keywordsFound, relevanceScore, hasExcludeTerm, hasRelevantWord };
        })
        .filter(a => a.hasRelevantWord && a.keywordsFound.length > 0 && !a.hasExcludeTerm)
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .filter((a, i, arr) => !arr.slice(0, i).some(p => areTitlesSimilar(p.title, a.title)))
        .map(({ hasExcludeTerm: _hasExcludeTerm, hasRelevantWord: _hasRelevantWord, ...a }) => a)
        .slice(0, 15);

      const result = {
        query: searchTerm,
        totalResults: articles.length,
        articles,
        searchedAt: new Date().toISOString(),
        note:
          articles.length === 0
            ? 'No negative news found about this center. This is a good sign, but always verify with local authorities.'
            : undefined,
      };

      newsCache.set(cacheKey, { data: result, timestamp: Date.now() });
      res.json(result);
    } catch (err) {
      console.error('Error searching news:', err);

      if (err.name === 'AbortError' || err.message === 'AbortError') {
        return res.json({
          query: req.query.query || req.query.daycare,
          totalResults: 0,
          articles: [],
          error: 'Search timed out',
          searchedAt: new Date().toISOString(),
        });
      }

      res.status(500).json({ error: 'Internal server error' });
    }
  });
}
