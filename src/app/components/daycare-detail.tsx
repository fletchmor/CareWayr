import {
  X,
  MapPin,
  Phone,
  Users,
  Calendar,
  ClipboardCheck,
  AlertCircle,
  Building2,
  Heart,
} from "lucide-react";
import type { Daycare } from "./daycare-card";

interface DaycareDetailProps {
  daycare: Daycare;
  onClose: () => void;
}

export function DaycareDetail({ daycare, onClose }: DaycareDetailProps) {
  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    // Handle MM/DD/YY format from API
    const parts = dateString.split("/");
    if (parts.length === 3) {
      const [month, day, year] = parts;
      const fullYear = parseInt(year) > 50 ? `19${year}` : `20${year}`;
      return new Date(`${fullYear}-${month}-${day}`).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
    return dateString;
  };

  return (
    <div className="bg-white h-full flex flex-col">
      {/* Header */}
      <div className="relative bg-teal-600 p-6 shrink-0">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors"
        >
          <X className="size-5 text-white" />
        </button>
        <h2 className="text-xl font-bold text-white mb-2 pr-12">{daycare.name}</h2>
        <div className="flex items-center gap-1 text-white/90 text-sm">
          <MapPin className="size-4" />
          <span>{daycare.address}</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Quick Info */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Phone className="size-4" />
              Phone
            </div>
            <p className="font-semibold text-gray-900">
              {daycare.phone || "N/A"}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Users className="size-4" />
              Capacity
            </div>
            <p className="font-semibold text-gray-900">{daycare.capacity} children</p>
          </div>
        </div>

        {/* Distance */}
        <div className="bg-teal-50 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="text-teal-700">Distance from your location</span>
            <span className="font-bold text-teal-700">{daycare.distance} miles</span>
          </div>
        </div>

        {/* Facility & Compliance Info */}
        <div className="bg-teal-50 rounded-xl p-5 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Building2 className="size-5 text-teal-600" />
            Facility Information
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Users className="size-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Facility Capacity</p>
                  <p className="font-semibold text-gray-900">
                    {daycare.capacity} children
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Calendar className="size-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">First Licensed</p>
                  <p className="font-semibold text-gray-900">
                    {formatDate(daycare.firstLicensedDate)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Inspection Info */}
        <div className="bg-gray-50 rounded-xl p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <ClipboardCheck className="size-5 text-gray-700" />
            Inspection History
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Calendar className="size-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Last Inspection</p>
                  <p className="font-semibold text-gray-900">
                    {formatDate(daycare.lastInspectionDate)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <ClipboardCheck className="size-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Inspections</p>
                  <p className="font-semibold text-gray-900">
                    {daycare.totalInspections} visits
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${daycare.totalComplaints === 0 ? "bg-green-100" : "bg-amber-100"}`}>
                  <AlertCircle className={`size-5 ${daycare.totalComplaints === 0 ? "text-green-600" : "text-amber-600"}`} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Complaints on Record</p>
                  <p className={`font-semibold ${daycare.totalComplaints === 0 ? "text-green-700" : "text-amber-700"}`}>
                    {daycare.totalComplaints === 0
                      ? "No complaints"
                      : `${daycare.totalComplaints} complaint${daycare.totalComplaints > 1 ? "s" : ""}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-100 bg-white shrink-0">
        <div className="flex flex-col gap-3">
          {daycare.phone && (
            <a
              href={`tel:${daycare.phone}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-teal-700 transition-colors"
            >
              <Phone className="size-4" />
              Call Childcare Center
            </a>
          )}
          <button
            onClick={() => {
              // TODO: Implement concierge service redirect
              alert("Concierge service coming soon!");
            }}
            className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 to-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:from-teal-600 hover:to-teal-700 transition-all shadow-md"
          >
            <Heart className="size-4" />
            Let CarefullyCare Help You
          </button>
        </div>
      </div>
    </div>
  );
}
