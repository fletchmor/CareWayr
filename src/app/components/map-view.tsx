import { useState } from "react";
import type { Daycare } from "./daycare-card";

// Real Manhattan daycare coordinates
const daycareCoordinates: Record<string, { lat: number; lng: number }> = {
  "1": { lat: 40.7074, lng: -74.0073 },  // Bright Horizons - 20 Pine St, Financial District
  "2": { lat: 40.7516, lng: -73.9785 },  // KinderCare - 90 Park Ave, Midtown
  "3": { lat: 40.7090, lng: -74.0147 },  // The Learning Experience - 28 Washington St
  "4": { lat: 40.7115, lng: -74.0167 },  // Battery Park City Day Nursery - 215 South End Ave
  "5": { lat: 40.7856, lng: -73.9719 },  // All My Children - 101 W 85th St, Upper West Side
  "6": { lat: 40.7946, lng: -73.9677 },  // KinderCare Columbus - 808 Columbus Ave
  "7": { lat: 40.7163, lng: -74.0046 },  // Buckle My Shoe - 40 Worth St, Tribeca
  "8": { lat: 40.7614, lng: -73.9863 },  // Star America - 780 8th Ave, Midtown West
  "9": { lat: 40.7244, lng: -74.0055 },  // Vivvi Tribeca - 75 Varick St
  "10": { lat: 40.7465, lng: -73.9878 }, // Chelsea Day School - 319 Fifth Ave
  "11": { lat: 40.7736, lng: -73.9527 }, // Primrose School - 401 E 82nd St, Upper East Side
  "12": { lat: 40.7178, lng: -74.0034 }, // Playgarden Prep - 95 Franklin St, Tribeca
  "13": { lat: 40.7256, lng: -73.9903 }, // Nord Anglia - 44 E 2nd St, East Village
  "14": { lat: 40.7051, lng: -74.0072 }, // Bright Horizons - 100 Wall St, Financial District
  "15": { lat: 40.7847, lng: -73.9512 }, // Manhattan Schoolhouse - 154 E 93rd St, Upper East Side
};

// User's location (City Hall area - central Lower Manhattan)
const USER_LOCATION = { lat: 40.7128, lng: -74.0060 };

const MAX_SELECTIONS = 3;

interface MapViewProps {
  daycares: Daycare[];
}

export function MapView({ daycares }: MapViewProps) {
  // Now stores an array of selected IDs (up to 3)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Get selected daycares data
  const selectedDaycares = selectedIds
    .map(id => daycares.find(d => d.id === id))
    .filter((d): d is Daycare => d !== undefined);

  // Handle checkbox change
  const handleSelect = (daycareId: string, checked: boolean) => {
    if (checked) {
      // Add if under limit
      if (selectedIds.length < MAX_SELECTIONS) {
        setSelectedIds([...selectedIds, daycareId]);
      }
    } else {
      // Remove from selection
      setSelectedIds(selectedIds.filter(id => id !== daycareId));
    }
  };

  // Generate Google Maps embed URL with multiple waypoints
  const getMapUrl = () => {
    if (selectedIds.length === 0) {
      // Default view centered on user location
      return `https://www.google.com/maps?q=${USER_LOCATION.lat},${USER_LOCATION.lng}&z=14&output=embed`;
    }

    if (selectedIds.length === 1) {
      // Single destination - show route
      const coords = daycareCoordinates[selectedIds[0]];
      return `https://www.google.com/maps?saddr=${USER_LOCATION.lat},${USER_LOCATION.lng}&daddr=${coords.lat},${coords.lng}&output=embed`;
    }

    // Multiple destinations - create waypoints
    // Format: saddr=start&daddr=dest1+to:dest2+to:dest3
    const waypoints = selectedIds
      .map(id => {
        const coords = daycareCoordinates[id];
        return `${coords.lat},${coords.lng}`;
      })
      .join("+to:");

    return `https://www.google.com/maps?saddr=${USER_LOCATION.lat},${USER_LOCATION.lng}&daddr=${waypoints}&output=embed`;
  };

  // Google Maps directions URL for "Get Directions" button (opens in new tab)
  const getDirectionsUrl = () => {
    if (selectedIds.length === 0) return "#";

    // Build multi-stop directions URL
    const destinations = selectedIds
      .map(id => {
        const coords = daycareCoordinates[id];
        return `${coords.lat},${coords.lng}`;
      })
      .join("/");

    return `https://www.google.com/maps/dir/${USER_LOCATION.lat},${USER_LOCATION.lng}/${destinations}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      <div className="flex flex-col lg:flex-row">
        {/* Daycare Selection Panel */}
        <div className="lg:w-72 p-4 border-b lg:border-b-0 lg:border-r border-gray-200 max-h-[600px] overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Select Daycares</h3>
            <span className="text-sm text-gray-500">
              {selectedIds.length}/{MAX_SELECTIONS}
            </span>
          </div>

          {selectedIds.length >= MAX_SELECTIONS && (
            <p className="text-xs text-amber-600 mb-3 bg-amber-50 p-2 rounded">
              Maximum {MAX_SELECTIONS} daycares selected
            </p>
          )}

          <div className="space-y-2">
            {daycares.map((daycare) => {
              const isSelected = selectedIds.includes(daycare.id);
              const isDisabled = !isSelected && selectedIds.length >= MAX_SELECTIONS;

              return (
                <label
                  key={daycare.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? "border-blue-500 bg-blue-50 cursor-pointer"
                      : isDisabled
                        ? "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                        : "border-gray-200 hover:bg-gray-50 cursor-pointer"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={isDisabled}
                    onChange={(e) => handleSelect(daycare.id, e.target.checked)}
                    className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50"
                  />
                  <div className="text-sm flex-1">
                    <div className="font-medium text-gray-900">{daycare.name}</div>
                    <div className="text-gray-500">{daycare.distance} mi away</div>
                    <div className="text-gray-400 text-xs mt-1">{daycare.address}</div>
                  </div>
                  {isSelected && (
                    <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                      {selectedIds.indexOf(daycare.id) + 1}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        {/* Map */}
        <div className="flex-1 flex flex-col">
          {selectedDaycares.length > 0 && (
            <div className="p-4 bg-blue-50 border-b border-blue-100">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-blue-900">
                  Route to {selectedDaycares.length} daycare{selectedDaycares.length > 1 ? "s" : ""}:
                </span>
                <div className="flex gap-2">
                  <a
                    href={getDirectionsUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Get Directions
                  </a>
                  <button
                    onClick={() => setSelectedIds([])}
                    className="px-4 py-2 bg-white text-gray-700 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                  >
                    Clear All
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedDaycares.map((daycare, index) => (
                  <span
                    key={daycare.id}
                    className="inline-flex items-center gap-1 bg-white px-3 py-1 rounded-full text-sm border border-blue-200"
                  >
                    <span className="bg-blue-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      {index + 1}
                    </span>
                    {daycare.name}
                    <button
                      onClick={() => setSelectedIds(selectedIds.filter(id => id !== daycare.id))}
                      className="ml-1 text-gray-400 hover:text-gray-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
          <iframe
            title="Map"
            width="100%"
            height={selectedDaycares.length > 0 ? "520" : "600"}
            style={{ border: 0 }}
            src={getMapUrl()}
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
