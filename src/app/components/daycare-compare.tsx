import {
  X,
  MapPin,
  Users,
  Calendar,
  ClipboardCheck,
  AlertCircle,
  Building2,
  Phone,
  ChevronRight,
  Clock,
} from "lucide-react";
import type { Daycare } from "./daycare-card";

// =============================================================================
// Types
// =============================================================================

interface DaycareCompareProps {
  daycares: Daycare[];
  onClose: () => void;
  onViewDetail: (daycare: Daycare) => void;
}

// =============================================================================
// Constants
// =============================================================================

const FACILITY_TYPE_LABELS: Record<string, string> = {
  "INFANT CENTER": "Infant Center",
  "DAY CARE CENTER": "Childcare Center",
  "PRESCHOOL": "Preschool",
  "SCHOOL AGE DAY CARE CENTER": "School Age Center",
};

// =============================================================================
// Utility Functions
// =============================================================================

const formatDate = (dateString: string | null): string => {
  if (!dateString) return "N/A";
  const parts = dateString.split("/");
  if (parts.length === 3) {
    const [month, day, year] = parts;
    const fullYear = year.length === 2 ? (parseInt(year) > 50 ? `19${year}` : `20${year}`) : year;
    return new Date(`${fullYear}-${month}-${day}`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
  return dateString;
};

const formatFacilityType = (type: string): string =>
  FACILITY_TYPE_LABELS[type] ?? type;

const getComplaintStyle = (count: number): string => {
  if (count === 0) return "text-green-700 font-semibold";
  if (count <= 2) return "text-amber-700 font-semibold";
  return "text-red-700 font-semibold";
};

const DAY_ABBR: Record<string, string> = {
  Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu",
  Friday: "Fri", Saturday: "Sat", Sunday: "Sun",
};

const compressHours = (hoursString: string): string => {
  const lines = hoursString.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return hoursString;

  const parsed = lines.map((line) => {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) return null;
    return { day: line.slice(0, colonIdx).trim(), hours: line.slice(colonIdx + 1).trim() };
  });

  if (parsed.some((p) => p === null)) return hoursString;

  const groups: { days: string[]; hours: string }[] = [];
  for (const { day, hours } of parsed as { day: string; hours: string }[]) {
    const last = groups[groups.length - 1];
    if (last && last.hours === hours) {
      last.days.push(day);
    } else {
      groups.push({ days: [day], hours });
    }
  }

  return groups
    .map((g) => {
      const first = DAY_ABBR[g.days[0]] ?? g.days[0];
      const last = DAY_ABBR[g.days[g.days.length - 1]] ?? g.days[g.days.length - 1];
      const dayLabel = g.days.length === 1 ? first : `${first}–${last}`;
      return `${dayLabel}: ${g.hours}`;
    })
    .join(", ");
};

const getBestComplaintsIndex = (daycares: Daycare[]): number => {
  const min = Math.min(...daycares.map((d) => d.totalComplaints));
  return daycares.findIndex((d) => d.totalComplaints === min);
};

// =============================================================================
// Sub-Components
// =============================================================================

interface RowProps {
  label: string;
  icon: typeof MapPin;
  values: (string | null)[];
  highlightIndex?: number;
  renderValue?: (value: string | null, index: number) => React.ReactNode;
}

function CompareRow({ label, icon: Icon, values, highlightIndex, renderValue }: RowProps) {
  return (
    <div className="grid gap-0" style={{ gridTemplateColumns: `140px repeat(${values.length}, 1fr)` }}>
      {/* Label cell */}
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b border-r border-gray-100">
        <Icon className="size-4 text-gray-400 shrink-0" aria-hidden="true" />
        <span className="text-xs font-medium text-gray-600 uppercase tracking-wide">{label}</span>
      </div>

      {/* Value cells */}
      {values.map((val, i) => (
        <div
          key={i}
          className={`px-4 py-3 border-b border-r border-gray-100 last:border-r-0 ${
            highlightIndex === i ? "bg-green-50" : "bg-white"
          }`}
        >
          {renderValue ? (
            renderValue(val, i)
          ) : (
            <span className="text-sm text-gray-800">{val ?? "—"}</span>
          )}
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function DaycareCompare({ daycares, onClose, onViewDetail }: DaycareCompareProps) {
  const bestComplaintsIndex = getBestComplaintsIndex(daycares);

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Compare daycare centers"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-t-2xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden mx-0 md:mx-4">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Compare Centers</h2>
            <p className="text-sm text-gray-500">{daycares.length} centers selected</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Close comparison"
          >
            <X className="size-5 text-gray-500" />
          </button>
        </header>

        {/* Scrollable content */}
        <div className="flex-1 overflow-auto">
          {/* Center name headers */}
          <div
            className="grid sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm"
            style={{ gridTemplateColumns: `140px repeat(${daycares.length}, 1fr)` }}
          >
            <div className="px-4 py-4 bg-gray-50 border-r border-gray-100" />
            {daycares.map((d, i) => (
              <div key={i} className="px-4 py-4 border-r border-gray-100 last:border-r-0">
                <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2">{d.name}</h3>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1 truncate">
                  <MapPin className="size-3 shrink-0" />
                  {d.address}
                </p>
              </div>
            ))}
          </div>

          {/* Comparison rows */}
          <CompareRow
            label="Type"
            icon={Building2}
            values={daycares.map((d) => d.facilityType ? formatFacilityType(d.facilityType) : null)}
          />

          <CompareRow
            label="Distance"
            icon={MapPin}
            values={daycares.map((d) => `${d.distance} mi`)}
            highlightIndex={daycares.reduce(
              (best, d, i) => d.distance < daycares[best].distance ? i : best,
              0
            )}
            renderValue={(val) => (
              <span className="text-sm font-medium text-teal-700">{val ?? "—"}</span>
            )}
          />

          <CompareRow
            label="Capacity"
            icon={Users}
            values={daycares.map((d) => `${d.capacity} children`)}
          />

          <CompareRow
            label="Phone"
            icon={Phone}
            values={daycares.map((d) => d.phone ?? null)}
            renderValue={(val) =>
              val ? (
                <a
                  href={`tel:${val}`}
                  className="text-sm text-teal-600 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {val}
                </a>
              ) : (
                <span className="text-sm text-gray-400">—</span>
              )
            }
          />

          <CompareRow
            label="Hours"
            icon={Clock}
            values={daycares.map((d) => d.hours ?? null)}
            renderValue={(val) => (
              <span className="text-sm text-gray-800">{val ? compressHours(val) : "—"}</span>
            )}
          />

          <CompareRow
            label="Licensed Since"
            icon={Calendar}
            values={daycares.map((d) => formatDate(d.firstLicensedDate))}
          />

          <CompareRow
            label="Last Inspection"
            icon={ClipboardCheck}
            values={daycares.map((d) => formatDate(d.lastInspectionDate))}
          />

          <CompareRow
            label="Inspections"
            icon={ClipboardCheck}
            values={daycares.map((d) => `${d.totalInspections}`)}
          />

          <CompareRow
            label="Complaints"
            icon={AlertCircle}
            values={daycares.map((d) => `${d.totalComplaints}`)}
            highlightIndex={bestComplaintsIndex}
            renderValue={(val, i) => (
              <span className={`text-sm ${getComplaintStyle(daycares[i].totalComplaints)}`}>
                {daycares[i].totalComplaints === 0 ? "None" : val}
              </span>
            )}
          />

          {/* View Details row */}
          <div
            className="grid border-t border-gray-200"
            style={{ gridTemplateColumns: `140px repeat(${daycares.length}, 1fr)` }}
          >
            <div className="px-4 py-4 bg-gray-50 border-r border-gray-100" />
            {daycares.map((d, i) => (
              <div key={i} className="px-3 py-4 border-r border-gray-100 last:border-r-0">
                <button
                  type="button"
                  onClick={() => {
                    onViewDetail(d);
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 bg-teal-600 text-white text-sm font-medium py-2.5 px-3 rounded-lg hover:bg-teal-700 transition-colors"
                >
                  View Details
                  <ChevronRight className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
