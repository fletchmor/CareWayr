import { MapPin, Clock, ChevronRight } from "lucide-react";

export interface Daycare {
  id: string;
  name: string;
  image: string;
  distance: number;
  address: string;
  price: number;
  ageRange: string;
  capacity: number;
  openTime: string;
  closeTime: string;
  description: string;
  // Compliance/Inspection fields
  firstLicensedDate: string;
  lastInspectionDate: string;
  totalInspections: number;
  totalComplaints: number;
}

interface DaycareCardProps {
  daycare: Daycare;
  isSelected?: boolean;
  onClick: () => void;
}

export function DaycareCard({ daycare, isSelected, onClick }: DaycareCardProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full bg-white rounded-xl overflow-hidden text-left transition-all border-2 ${
        isSelected
          ? "border-blue-600 shadow-lg ring-2 ring-blue-100"
          : "border-gray-100 hover:border-gray-200 hover:shadow-md"
      }`}
    >
      <div className="flex">
        <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0">
          <img
            src={daycare.image}
            alt={daycare.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 p-4 min-w-0">
          <h3 className="font-semibold text-gray-900 mb-1 truncate">
            {daycare.name}
          </h3>

          <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{daycare.address}</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {daycare.openTime} - {daycare.closeTime}
            </span>
            <span className="text-blue-600 font-medium">
              {daycare.distance} mi
            </span>
          </div>
        </div>

        <div className="flex items-center pr-3">
          <ChevronRight className={`size-5 transition-colors ${isSelected ? "text-blue-600" : "text-gray-400"}`} />
        </div>
      </div>
    </button>
  );
}
