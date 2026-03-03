import { MapPin, ChevronRight, Check, Navigation } from "lucide-react";
import { compressHours } from "../utils/hours";

// =============================================================================
// Types
// =============================================================================

export interface Daycare {
  id: string;
  name: string;
  address: string;
  distance: number;
  capacity: number;
  lat: number;
  lng: number;
  facilityNumber?: string;
  facilityType?: string;
  hours?: string;
  phone?: string;
  status?: string;
  firstLicensedDate: string;
  lastInspectionDate: string;
  totalInspections: number;
  totalComplaints: number;
  stateCode?: string;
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

// =============================================================================
// Constants
// =============================================================================

const FACILITY_TYPE_LABELS: Record<string, string> = {
  "INFANT CENTER": "Infant Center",
  "DAY CARE CENTER": "Childcare Center",
  "PRESCHOOL": "Preschool",
  "SCHOOL AGE DAY CARE CENTER": "School Age Center",
};

const FACILITY_TYPE_STYLES: Record<string, string> = {
  infant: "bg-pink-100 text-pink-700",
  preschool: "bg-purple-100 text-purple-700",
  school: "bg-blue-100 text-blue-700",
  default: "bg-teal-100 text-teal-700",
};

// =============================================================================
// Utility Functions
// =============================================================================

/** Formats raw facility type from database to display label */
const formatFacilityType = (type: string): string => {
  return FACILITY_TYPE_LABELS[type] ?? type;
};

/** Returns appropriate style classes based on facility type */
const getFacilityTypeStyle = (type: string): string => {
  const typeLower = type.toLowerCase();

  if (typeLower.includes("infant")) return FACILITY_TYPE_STYLES.infant;
  if (typeLower.includes("preschool")) return FACILITY_TYPE_STYLES.preschool;
  if (typeLower.includes("school")) return FACILITY_TYPE_STYLES.school;

  return FACILITY_TYPE_STYLES.default;
};

/** Returns card border/shadow styles based on state */
const getCardStyles = (isCompared: boolean, isSelected: boolean, isPinned: boolean): string => {
  if (isCompared) return "border-teal-600 shadow-lg ring-2 ring-teal-100";
  if (isSelected) return "border-teal-600 shadow-lg ring-2 ring-teal-100";
  if (isPinned) return "border-teal-400 shadow-md";
  return "border-gray-100 hover:border-gray-200 hover:shadow-md";
};

// =============================================================================
// Sub-Components
// =============================================================================

interface CompareButtonProps {
  isCompared: boolean;
  canCompare: boolean;
  onClick: () => void;
}

function CompareButton({ isCompared, canCompare, onClick }: CompareButtonProps) {
  const isDisabled = !canCompare && !isCompared;

  const getButtonStyle = () => {
    if (isCompared) return "bg-teal-600 border-teal-600 text-white";
    if (canCompare) return "border-gray-300 hover:border-teal-400 text-transparent";
    return "border-gray-200 bg-gray-50 cursor-not-allowed text-transparent";
  };

  const getTooltip = () => {
    if (isCompared) return "Remove from comparison";
    if (canCompare) return "Add to comparison (max 3)";
    return "Maximum 3 selected";
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      disabled={isDisabled}
      aria-label={getTooltip()}
      aria-pressed={isCompared}
      title={getTooltip()}
      className={`shrink-0 mr-2 w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${getButtonStyle()}`}
    >
      <Check className="size-4" strokeWidth={3} />
    </button>
  );
}

interface MapPinButtonProps {
  isPinned: boolean;
  onClick: () => void;
}

function MapPinButton({ isPinned, onClick }: MapPinButtonProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={isPinned ? "Hide route" : "Show route"}
      aria-pressed={isPinned}
      className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${
        isPinned ? "text-teal-600" : "text-gray-400 hover:text-teal-600"
      }`}
    >
      <Navigation className="size-3.5" />
      {isPinned ? "Hide route" : "Show route"}
    </button>
  );
}

interface FacilityBadgeProps {
  type: string;
}

function FacilityBadge({ type }: FacilityBadgeProps) {
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded mb-2 ${getFacilityTypeStyle(type)}`}>
      {formatFacilityType(type)}
    </span>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function DaycareCard({
  daycare,
  isSelected = false,
  isPinned = false,
  isCompared = false,
  canCompare = true,
  onClick,
  onPinClick,
  onCompareToggle,
}: DaycareCardProps) {
  return (
    <article
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      aria-label={`${daycare.name} - ${daycare.distance} miles away`}
      className={`w-full bg-white rounded-xl overflow-hidden text-left transition-all border-2 cursor-pointer ${getCardStyles(isCompared, isSelected, isPinned)}`}
    >
      <div className="flex p-4 pb-3">
        {/* Compare Checkbox */}
        {onCompareToggle && (
          <CompareButton
            isCompared={isCompared}
            canCompare={canCompare}
            onClick={onCompareToggle}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 mb-1 truncate">
            {daycare.name}
          </h3>

          <address className="flex items-center gap-1 text-sm text-gray-500 mb-1 not-italic">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{daycare.address}</span>
          </address>

          {daycare.facilityType && <FacilityBadge type={daycare.facilityType} />}

          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span>Capacity: {daycare.capacity}</span>

            {daycare.hours && (
              <>
                <span className="text-gray-300" aria-hidden="true">|</span>
                <span>{compressHours(daycare.hours, ", ")}</span>
              </>
            )}

            <span className="text-teal-600 font-medium">
              {daycare.distance} mi
            </span>
          </div>
        </div>

        {/* Chevron */}
        <div className="flex items-center pl-3" aria-hidden="true">
          <ChevronRight
            className={`size-5 transition-colors ${isSelected ? "text-teal-600" : "text-gray-400"}`}
          />
        </div>
      </div>

      {/* Show Route footer */}
      {onPinClick && (
        <div className="border-t border-gray-100 px-4 py-2">
          <MapPinButton isPinned={isPinned} onClick={onPinClick} />
        </div>
      )}
    </article>
  );
}
