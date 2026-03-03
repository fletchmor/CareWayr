import { useState } from "react";
import { ArrowLeft, Newspaper, Search, Info } from "lucide-react";
import { NewsSearch } from "@/app/components/news-search";

interface NewsPageProps {
  onBack: () => void;
}

export function NewsPage({ onBack }: NewsPageProps) {
  const [centerName, setCenterName] = useState("");
  const [city, setCity] = useState("");
  const [searchQuery, setSearchQuery] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = [centerName.trim(), city.trim()].filter(Boolean);
    if (parts.length === 0) return;
    setSearchQuery(parts.join(" "));
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="size-5" />
            <span className="font-medium">Back</span>
          </button>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="CareWayr Logo" className="size-6" />
            <span className="font-bold text-xl text-gray-900">CareWayr</span>
          </div>
          <div className="w-20" />
        </div>
      </header>

      {/* Hero */}
      <div className="bg-gradient-to-r from-violet-500 to-violet-600 text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Newspaper className="size-8" />
          </div>
          <h1 className="text-3xl font-bold mb-3">News & Incident Search</h1>
          <p className="text-lg text-white/90 max-w-2xl mx-auto">
            Search publicly available news for incidents, investigations, or safety concerns
            at a specific childcare center.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Search Form */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="center-name" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Childcare Center Name
                </label>
                <input
                  id="center-name"
                  type="text"
                  value={centerName}
                  onChange={(e) => setCenterName(e.target.value)}
                  placeholder="e.g. Bright Stars Child Dev. Center"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 outline-none transition-all text-gray-900 placeholder-gray-400"
                />
              </div>
              <div>
                <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1.5">
                  City <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. San Jose"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 outline-none transition-all text-gray-900 placeholder-gray-400"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!centerName.trim() && !city.trim()}
              className="w-full sm:w-auto px-8 py-3 bg-violet-600 text-white rounded-xl font-semibold hover:bg-violet-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              <Search className="size-5" />
              Search News
            </button>
          </form>

          <div className="mt-4 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded-xl p-3">
            <Info className="size-4 shrink-0 mt-0.5" />
            <span>
              Results are filtered for childcare-relevant incidents — abuse, neglect, investigations,
              licensing actions, and safety concerns. Covers the last 30 days from thousands of sources.
            </span>
          </div>
        </div>

        {/* Results */}
        {searchQuery && (
          <NewsSearch
            key={searchQuery}
            initialQuery={searchQuery}
            autoSearch={true}
          />
        )}
      </div>
    </div>
  );
}
