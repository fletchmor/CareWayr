import { useState, useEffect } from "react";
import {
  Search,
  Newspaper,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Calendar,
  Globe,
  Info,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface NewsArticle {
  title: string;
  description?: string;
  url: string;
  source: string;
  date: string | null;
  imageUrl?: string;
  keywordsFound: string[];
  relevanceScore: number;
}

interface NewsSearchResult {
  query: string;
  totalResults: number;
  articles: NewsArticle[];
  searchedAt: string;
  error?: string;
  note?: string;
}

interface NewsSearchProps {
  initialQuery?: string;
  autoSearch?: boolean;
  compact?: boolean;
}

// =============================================================================
// Constants
// =============================================================================

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const MAX_COMPACT_ARTICLES = 3;

// =============================================================================
// Utility Functions
// =============================================================================

const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return "Unknown date";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getArticleCountText = (count: number): string => {
  return `${count} article${count !== 1 ? "s" : ""} found`;
};

// =============================================================================
// Sub-Components
// =============================================================================

function LoadingSpinner({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center py-6">
      <Loader2 className="size-5 text-orange-600 animate-spin" aria-hidden="true" />
      <span className="ml-2 text-sm text-gray-600">{message}</span>
    </div>
  );
}

function NoResultsMessage({ note }: { note?: string }) {
  return (
    <div className="text-center py-4">
      <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
        <Newspaper className="size-6 text-green-600" aria-hidden="true" />
      </div>
      <p className="text-green-800 font-medium">No negative news found</p>
      <p className="text-sm text-gray-500 mt-1">
        {note || "No concerning news articles were found for this facility."}
      </p>
    </div>
  );
}

interface CompactArticleCardProps {
  article: NewsArticle;
}

function CompactArticleCard({ article }: CompactArticleCardProps) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-white rounded-lg p-3 border border-orange-200 hover:border-orange-400 transition-colors"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="size-4 text-orange-500 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 line-clamp-2">
            {article.title}
          </p>
          <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
            <span>{article.source}</span>
            <span aria-hidden="true">•</span>
            <span>{formatDate(article.date)}</span>
          </div>
        </div>
        <ExternalLink className="size-4 text-gray-400 shrink-0" aria-hidden="true" />
      </div>
    </a>
  );
}

interface FullArticleCardProps {
  article: NewsArticle;
}

function FullArticleCard({ article }: FullArticleCardProps) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-white rounded-xl border border-gray-200 p-5 hover:border-teal-300 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
            {article.title}
          </h3>

          {article.description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">
              {article.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-3">
            <span className="flex items-center gap-1">
              <Globe className="size-4" aria-hidden="true" />
              {article.source}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="size-4" aria-hidden="true" />
              {formatDate(article.date)}
            </span>
          </div>

          {article.keywordsFound.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {article.keywordsFound.map((kw, j) => (
                <span
                  key={j}
                  className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs font-medium"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>

        <ExternalLink className="size-5 text-gray-400 shrink-0" aria-hidden="true" />
      </div>
    </a>
  );
}

interface SearchFormProps {
  query: string;
  loading: boolean;
  onQueryChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

function SearchForm({ query, loading, onQueryChange, onSubmit }: SearchFormProps) {
  return (
    <form onSubmit={onSubmit} className="mb-8">
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-gray-400" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Enter daycare name to search for news..."
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 outline-none transition-all"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="px-6 py-3 bg-teal-600 text-white rounded-xl font-medium hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          {loading ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="size-5" aria-hidden="true" />
          )}
          Search
        </button>
      </div>
    </form>
  );
}

function InfoBanner() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
      <Info className="size-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="text-sm text-amber-800">
        <p className="font-medium">About this search</p>
        <p className="mt-1">
          Searches Google News for articles about daycare incidents (abuse, neglect, investigations,
          licensing actions, and safety concerns). Results are filtered to show only relevant
          childcare news from local and national sources.
        </p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16">
      <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
        <Newspaper className="size-10 text-gray-400" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">
        Search for Daycare News
      </h3>
      <p className="text-gray-500 max-w-md mx-auto">
        Enter a daycare name above to search for any negative news coverage,
        investigations, or incidents that have been reported.
      </p>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function NewsSearch({ initialQuery = "", autoSearch = false, compact = false }: NewsSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<NewsSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showAllArticles, setShowAllArticles] = useState(false);

  const searchNews = async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (!q.trim()) return;

    setLoading(true);
    setHasSearched(true);

    try {
      const response = await fetch(
        `${API_URL}/api/news/search?query=${encodeURIComponent(q.trim())}`
      );
      if (!response.ok) {
        throw new Error("Failed to search news");
      }
      const data = await response.json();
      setResults(data);
    } catch (err) {
      setResults({
        query: q,
        totalResults: 0,
        articles: [],
        searchedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : "Search failed",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (autoSearch && initialQuery) {
      searchNews(initialQuery);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchNews();
  };

  // Compact version for embedding in detail view
  if (compact) {
    return (
      <div className="bg-orange-50 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Newspaper className="size-5 text-orange-600" aria-hidden="true" />
          News Monitoring
          <span className="ml-auto text-xs text-orange-600 font-normal flex items-center gap-1">
            <Info className="size-3" aria-hidden="true" />
            Powered by NewsAPI
          </span>
        </h3>

        {loading && <LoadingSpinner message="Searching news..." />}

        {!loading && !hasSearched && (
          <button
            type="button"
            onClick={() => searchNews(initialQuery)}
            className="w-full py-3 px-4 bg-orange-100 hover:bg-orange-200 text-orange-800 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Search className="size-4" aria-hidden="true" />
            Search for news about this facility
          </button>
        )}

        {!loading && hasSearched && results && (
          <>
            {results.error && (
              <div className="text-sm text-red-600 bg-red-50 rounded-lg p-3 mb-3">
                {results.error}
              </div>
            )}
            {results.totalResults === 0 ? (
              <NoResultsMessage note={results.note} />
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-orange-800 font-medium">
                  {getArticleCountText(results.totalResults)}
                </p>
                {results.articles
                  .slice(0, showAllArticles ? results.articles.length : MAX_COMPACT_ARTICLES)
                  .map((article, i) => (
                    <CompactArticleCard key={i} article={article} />
                  ))}
                {results.articles.length > MAX_COMPACT_ARTICLES && (
                  <button
                    type="button"
                    onClick={() => setShowAllArticles(!showAllArticles)}
                    className="w-full text-xs text-center text-orange-600 hover:text-orange-800 font-medium transition-colors"
                  >
                    {showAllArticles
                      ? "Show fewer articles"
                      : `+${results.articles.length - MAX_COMPACT_ARTICLES} more articles`}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // Full page version
  return (
    <div className="max-w-4xl mx-auto">
      <SearchForm
        query={query}
        loading={loading}
        onQueryChange={setQuery}
        onSubmit={handleSubmit}
      />

      <InfoBanner />

      {loading && (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 className="size-10 text-teal-600 animate-spin mb-4" aria-hidden="true" />
          <p className="text-gray-600">Searching news sources...</p>
          <p className="text-sm text-gray-400 mt-1">This may take a few seconds</p>
        </div>
      )}

      {!loading && results && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              {results.totalResults === 0 ? "No results found" : getArticleCountText(results.totalResults)}
            </h2>
            <p className="text-sm text-gray-500">
              Searched: "{results.query}"
            </p>
          </div>

          {results.totalResults === 0 ? (
            <div className="bg-green-50 rounded-xl p-8 text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Newspaper className="size-8 text-green-600" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-green-800 mb-2">
                No Negative News Found
              </h3>
              <p className="text-green-700">
                {results.note || `No concerning news articles were found for "${results.query}". This is a good sign, but always do your own research.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {results.articles.map((article, i) => (
                <FullArticleCard key={i} article={article} />
              ))}
            </div>
          )}

          {results.error && (
            <div className="mt-4 bg-red-50 text-red-700 rounded-lg p-4 text-sm">
              Note: {results.error}
            </div>
          )}
        </div>
      )}

      {!loading && !results && <EmptyState />}
    </div>
  );
}
