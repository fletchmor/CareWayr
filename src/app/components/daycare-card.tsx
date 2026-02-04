import { MapPin, ChevronRight, Map, Check } from "lucide-react";

export interface Daycare {
  id: string;
  name: string;
  facilityNumber?: string;
  address: string;
  distance: number;
  capacity: number;
  phone?: string;
  status?: string;
  // Compliance/Inspection fields
  firstLicensedDate: string;
  lastInspectionDate: string;
  totalInspections: number;
  totalComplaints: number;
  // Location
  lat: number;
  lng: number;
  // Optional fields (for backward compatibility)
  image?: string;
  price?: number;
  ageRange?: string;
  openTime?: string;
  closeTime?: string;
  description?: string;
}

interface DaycareCardProps {
  daycare: Daycare;
  isSelected?: boolean;
  isPinned?: boolean;
  isCompared?: boolean;
  canCompare?: boolean;
  onClick: () => void;
  onPinClick?: () => void;
  onCompareToggle?: () => void;
}

export function DaycareCard({
  daycare,
  isSelected,
  isPinned,
  isCompared,
  canCompare = true,
  onClick,
  onPinClick,
  onCompareToggle,
}: DaycareCardProps) {
  return (
    <div
      className={`w-full bg-white rounded-xl overflow-hidden text-left transition-all border-2 ${
        isCompared
          ? "border-blue-600 shadow-lg ring-2 ring-blue-100"
          : isSelected
          ? "border-teal-600 shadow-lg ring-2 ring-teal-100"
          : isPinned
          ? "border-teal-400 shadow-md"
          : "border-gray-100 hover:border-gray-200 hover:shadow-md"
      }`}
    >
      <div className="flex p-4">
        {/* Compare checkbox */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCompareToggle?.();
          }}
          disabled={!canCompare && !isCompared}
          className={`shrink-0 mr-2 w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
            isCompared
              ? "bg-blue-600 border-blue-600 text-white"
              : canCompare
              ? "border-gray-300 hover:border-blue-400 text-transparent"
              : "border-gray-200 bg-gray-50 cursor-not-allowed text-transparent"
          }`}
          title={isCompared ? "Remove from comparison" : canCompare ? "Add to comparison (max 3)" : "Maximum 3 selected"}
        >
          <Check className="size-4" strokeWidth={3} />
        </button>

        {/* Map pin button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPinClick?.();
          }}
          className={`shrink-0 mr-3 p-2 rounded-lg transition-colors ${
            isPinned
              ? "bg-teal-100 text-teal-600"
              : "bg-gray-100 text-gray-500 hover:bg-teal-50 hover:text-teal-600"
          }`}
          title="Show on map"
        >
          <Map className="size-5" />
        </button>

        {/* Main content - clickable for details */}
        <button
          onClick={onClick}
          className="flex-1 min-w-0 text-left"
        >
          <h3 className="font-semibold text-gray-900 mb-1 truncate">
            {daycare.name}
          </h3>

          <div className="flex items-center gap-1 text-sm text-gray-500 mb-1">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{daycare.address}</span>
          </div>

          {/* Daycare type based on capacity */}
          <div className="text-xs text-teal-600 font-medium mb-2">
            {daycare.capacity <= 20 ? "Infant Care" :
             daycare.capacity <= 50 ? "Preschool" :
             daycare.capacity <= 100 ? "Daycare Center" :
             "Large Daycare Center"}
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span className="inline-flex items-center gap-1">
              Capacity: {daycare.capacity}
            </span>
            <span className="text-teal-600 font-medium">
              {daycare.distance} mi
            </span>
          </div>
        </button>

        <div className="flex items-center pl-3">
          <ChevronRight className={`size-5 transition-colors ${isSelected ? "text-teal-600" : "text-gray-400"}`} />
        </div>
      </div>
    </div>
  );
}
