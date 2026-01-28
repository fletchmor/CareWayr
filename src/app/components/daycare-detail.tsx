import {
  X,
  MapPin,
  Clock,
  Users,
  Calendar,
  ClipboardCheck,
  AlertCircle,
  Building2,
  ExternalLink,
} from "lucide-react";
import type { Daycare } from "./daycare-card";

interface DaycareDetailProps {
  daycare: Daycare;
  onClose: () => void;
}

export function DaycareDetail({ daycare, onClose }: DaycareDetailProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="bg-white h-full flex flex-col">
      {/* Header with image */}
      <div className="relative h-48 shrink-0">
        <img
          src={daycare.image}
          alt={daycare.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <button
          onClick={onClose}
          className="absolute top-4 right-4 bg-white/90 hover:bg-white p-2 rounded-full transition-colors"
        >
          <X className="size-5 text-gray-700" />
        </button>
        <div className="absolute bottom-4 left-4 right-4">
          <h2 className="text-xl font-bold text-white mb-1">{daycare.name}</h2>
          <div className="flex items-center gap-1 text-white/90 text-sm">
            <MapPin className="size-4" />
            <span>{daycare.address}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Quick Info */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Clock className="size-4" />
              Hours
            </div>
            <p className="font-semibold text-gray-900">
              {daycare.openTime} - {daycare.closeTime}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Users className="size-4" />
              Ages
            </div>
            <p className="font-semibold text-gray-900">{daycare.ageRange}</p>
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-2">About</h3>
          <p className="text-gray-600 leading-relaxed">{daycare.description}</p>
        </div>

        {/* Facility & Compliance Info */}
        <div className="bg-blue-50 rounded-xl p-5 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Building2 className="size-5 text-blue-600" />
            Facility Information
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Users className="size-5 text-blue-600" />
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
                  <Calendar className="size-5 text-blue-600" />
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
        <div className="flex gap-3">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(daycare.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 transition-colors"
          >
            Get Directions
            <ExternalLink className="size-4" />
          </a>
          <button
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
