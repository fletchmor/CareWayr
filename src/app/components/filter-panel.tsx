import { Sliders } from "lucide-react";

export interface Filters {
  maxDistance: number;
  minRating: number;
  maxPrice: number;
  ageGroups: string[];
}

interface FilterPanelProps {
  filters: Filters;
  onFilterChange: (filters: Filters) => void;
}

export function FilterPanel({ filters, onFilterChange }: FilterPanelProps) {
  const ageGroupOptions = [
    "Infants (0-1)",
    "Toddlers (1-3)",
    "Preschool (3-5)",
    "School Age (5+)"
  ];

  const handleAgeGroupToggle = (ageGroup: string) => {
    const newAgeGroups = filters.ageGroups.includes(ageGroup)
      ? filters.ageGroups.filter(g => g !== ageGroup)
      : [...filters.ageGroups, ageGroup];
    
    onFilterChange({ ...filters, ageGroups: newAgeGroups });
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
      <div className="flex items-center gap-2 mb-6">
        <Sliders className="size-5 text-gray-700" />
        <h2 className="text-xl">Filters</h2>
      </div>
      
      <div className="space-y-6">
        {/* Distance Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Max Distance: {filters.maxDistance} miles
          </label>
          <input
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={filters.maxDistance}
            onChange={(e) => onFilterChange({ ...filters, maxDistance: Number(e.target.value) })}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0.5 mi</span>
            <span>10 mi</span>
          </div>
        </div>

        {/* Rating Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Minimum Rating: {filters.minRating}+
          </label>
          <input
            type="range"
            min="0"
            max="5"
            step="0.5"
            value={filters.minRating}
            onChange={(e) => onFilterChange({ ...filters, minRating: Number(e.target.value) })}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Any</span>
            <span>5★</span>
          </div>
        </div>

        {/* Price Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Max Monthly Price: ${filters.maxPrice}
          </label>
          <input
            type="range"
            min="1500"
            max="3500"
            step="100"
            value={filters.maxPrice}
            onChange={(e) => onFilterChange({ ...filters, maxPrice: Number(e.target.value) })}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>$1,500</span>
            <span>$3,500</span>
          </div>
        </div>

        {/* Age Groups Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Age Groups
          </label>
          <div className="space-y-2">
            {ageGroupOptions.map((ageGroup) => (
              <label key={ageGroup} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.ageGroups.includes(ageGroup)}
                  onChange={() => handleAgeGroupToggle(ageGroup)}
                  className="size-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-sm text-gray-700">{ageGroup}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Reset Button */}
        <button
          onClick={() => onFilterChange({
            maxDistance: 10,
            minRating: 0,
            maxPrice: 3500,
            ageGroups: []
          })}
          className="w-full py-2 px-4 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
        >
          Reset Filters
        </button>
      </div>
    </div>
  );
}
