import { ArrowLeft, AlertTriangle, Search, Newspaper } from "lucide-react";
import { NewsSearch } from "./news-search";

interface NewsSearchPageProps {
  onBack: () => void;
}

export function NewsSearchPage({ onBack }: NewsSearchPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="size-5" />
            <span className="font-medium">Back</span>
          </button>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Carefullycare Logo" className="size-6" />
            <span className="font-bold text-xl text-gray-900">Carefullycare</span>
          </div>
          <div className="w-20" /> {/* Spacer for centering */}
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Newspaper className="size-8" />
          </div>
          <h1 className="text-3xl font-bold mb-3">Daycare News Monitor</h1>
          <p className="text-lg text-white/90 max-w-2xl mx-auto">
            Search for news coverage about any daycare facility. We scan thousands of news sources
            for reports of incidents, investigations, and safety concerns.
          </p>
        </div>
      </div>

      {/* How it works */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-3 gap-6 mb-10">
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="bg-teal-100 w-10 h-10 rounded-lg flex items-center justify-center mb-3">
              <Search className="size-5 text-teal-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Enter Daycare Name</h3>
            <p className="text-sm text-gray-500">
              Type the name of the daycare, preschool, or childcare center you want to research.
            </p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="bg-orange-100 w-10 h-10 rounded-lg flex items-center justify-center mb-3">
              <AlertTriangle className="size-5 text-orange-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">We Filter Results</h3>
            <p className="text-sm text-gray-500">
              Our system searches for keywords related to abuse, neglect, investigations, and safety issues.
            </p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="bg-blue-100 w-10 h-10 rounded-lg flex items-center justify-center mb-3">
              <Newspaper className="size-5 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Review Articles</h3>
            <p className="text-sm text-gray-500">
              View relevant news articles with source, date, and sentiment analysis to make informed decisions.
            </p>
          </div>
        </div>

        {/* Search Component */}
        <NewsSearch />
      </div>

      {/* Disclaimer */}
      <div className="max-w-4xl mx-auto px-4 pb-12">
        <div className="bg-gray-100 rounded-xl p-5 text-sm text-gray-600">
          <p className="font-medium text-gray-700 mb-2">Disclaimer</p>
          <p>
            This news search tool is provided for informational purposes only. The presence or absence of news
            articles does not guarantee the safety or quality of a childcare facility. News coverage may include
            unverified allegations. Always conduct your own research, visit facilities in person, and verify
            licensing status with official sources like the California Department of Social Services.
          </p>
        </div>
      </div>
    </div>
  );
}
