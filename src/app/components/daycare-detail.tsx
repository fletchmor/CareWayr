import { useState, useEffect } from "react";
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
  ChevronDown,
  ChevronUp,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  ExternalLink,
  Car,
  Footprints,
  Clock,
} from "lucide-react";
import type { Daycare } from "./daycare-card";
import { NewsSearch } from "./news-search";

// =============================================================================
// Types
// =============================================================================

interface Deficiency {
  type: string;
  dueDate: string;
  citation: string;
  description: string;
}

interface Report {
  index: number;
  type: "complaint" | "inspection";
  date: string | null;
  outcome: "Substantiated" | "Unsubstantiated" | "Inconclusive" | null;
  allegations: string[];
  findings: string | null;
  findingsTruncated?: boolean;
  deficiencies: Deficiency[];
  narrative: string | null;
  narrativeTruncated?: boolean;
}

interface TravelInfo {
  duration: string;
  distance: string;
}

interface DaycareDetailProps {
  daycare: Daycare;
  userLocation?: { lat: number; lng: number };
  onClose: () => void;
  onConcierge?: () => void;
}

// =============================================================================
// Constants
// =============================================================================

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const CDSS_BASE_URL = "https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail";

const OUTCOME_STYLES: Record<string, { icon: typeof AlertTriangle; colorClass: string }> = {
  Substantiated: { icon: AlertTriangle, colorClass: "text-red-700 bg-red-50 text-red-500" },
  Unsubstantiated: { icon: CheckCircle2, colorClass: "text-green-700 bg-green-50 text-green-500" },
  Inconclusive: { icon: XCircle, colorClass: "text-amber-700 bg-amber-50 text-amber-500" },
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
      month: "long",
      day: "numeric",
    });
  }
  return dateString;
};

const DAY_ABBR: Record<string, string> = {
  Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu",
  Friday: "Fri", Saturday: "Sat", Sunday: "Sun",
};

const normalizeHours = (s: string) =>
  s.replace(/[\u2013\u2014\u2212]/g, "-").replace(/\s+/g, " ").trim();

const compressHours = (hoursString: string): string => {
  const lines = hoursString.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return hoursString;

  const parsed = lines.map((line) => {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) return null;
    return { day: line.slice(0, colonIdx).trim(), hours: normalizeHours(line.slice(colonIdx + 1)) };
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
    .join("\n");
};

const getOutcomeStyle = (outcome: Report["outcome"]) => {
  if (!outcome) return null;
  return OUTCOME_STYLES[outcome] || null;
};

// =============================================================================
// Sub-Components
// =============================================================================

interface InfoCardProps {
  icon: typeof Phone;
  label: string;
  value: string;
}

function InfoCard({ icon: Icon, label, value }: InfoCardProps) {
  return (
    <div className="bg-gray-50 rounded-xl p-4">
      <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </div>
      <p className="font-semibold text-gray-900">{value}</p>
    </div>
  );
}

interface FacilityInfoRowProps {
  icon: typeof Users;
  label: string;
  value: string;
  iconBgClass?: string;
  iconColorClass?: string;
  valueColorClass?: string;
}

function FacilityInfoRow({
  icon: Icon,
  label,
  value,
  iconBgClass = "bg-white",
  iconColorClass = "text-teal-600",
  valueColorClass = "text-gray-900",
}: FacilityInfoRowProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className={`${iconBgClass} p-2 rounded-lg`}>
          <Icon className={`size-5 ${iconColorClass}`} aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className={`font-semibold ${valueColorClass}`}>{value}</p>
        </div>
      </div>
    </div>
  );
}

interface ReportCardProps {
  report: Report;
  isExpanded: boolean;
  onToggle: () => void;
}

function ReportCard({ report, isExpanded, onToggle }: ReportCardProps) {
  const outcomeStyle = getOutcomeStyle(report.outcome);
  const OutcomeIcon = outcomeStyle?.icon;
  const isComplaint = report.type === "complaint";

  return (
    <div className={`bg-white rounded-lg border overflow-hidden ${isComplaint ? "border-red-300" : "border-gray-200"}`}>
      <button
        type="button"
        onClick={onToggle}
        className={`w-full p-3 flex items-center justify-between text-left transition-colors ${isComplaint ? "hover:bg-red-50/50" : "hover:bg-gray-50/50"}`}
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-3">
          {isComplaint ? (
            <AlertTriangle className="size-4 text-red-500 shrink-0" aria-hidden="true" />
          ) : (
            <ClipboardCheck className="size-4 text-gray-600 shrink-0" aria-hidden="true" />
          )}
          <div>
            <p className={`font-medium text-sm ${isComplaint ? "text-red-700" : "text-gray-900"}`}>
              {isComplaint ? "Complaint Investigation" : "Facility Inspection"}
            </p>
            <p className="text-xs text-gray-500">{formatDate(report.date)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {report.outcome && outcomeStyle && OutcomeIcon && (
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 ${outcomeStyle.colorClass.split(" ").slice(0, 2).join(" ")}`}
            >
              <OutcomeIcon className={`size-4 ${outcomeStyle.colorClass.split(" ")[2]}`} />
              {report.outcome}
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="size-4 text-gray-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-4 text-gray-400" aria-hidden="true" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className={`px-3 pb-3 border-t ${isComplaint ? "border-red-100" : "border-gray-100"}`}>
          {report.allegations.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-gray-700 mb-1">Allegation:</p>
              {report.allegations.map((allegation, i) => (
                <p key={i} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                  {allegation}
                </p>
              ))}
            </div>
          )}

          {report.findings && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-gray-700 mb-1">Findings:</p>
              <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded whitespace-pre-wrap">
                {report.findings}
                {report.findingsTruncated && (
                  <span className="text-amber-600 italic">
                    {" "}
                    [View full report on CDSS for complete details]
                  </span>
                )}
              </p>
            </div>
          )}

          {report.narrative && !report.findings && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-gray-700 mb-1">Narrative:</p>
              <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded whitespace-pre-wrap">
                {report.narrative}
                {report.narrativeTruncated && (
                  <span className="text-amber-600 italic">
                    {" "}
                    [View full report on CDSS for complete details]
                  </span>
                )}
              </p>
            </div>
          )}

          {report.deficiencies.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-gray-700 mb-1">
                Deficiencies ({report.deficiencies.length}):
              </p>
              <div className="space-y-2">
                {report.deficiencies.map((def, i) => (
                  <div key={i} className="text-sm bg-red-50 p-2 rounded border border-red-100">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                          def.type === "Type A"
                            ? "bg-red-200 text-red-800"
                            : "bg-amber-200 text-amber-800"
                        }`}
                      >
                        {def.type}
                      </span>
                      <span className="text-xs text-gray-500">Citation: {def.citation}</span>
                    </div>
                    <p className="text-gray-700">{def.description}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Correction due: {formatDate(def.dueDate)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CleanRecordBadge() {
  return (
    <div className="bg-green-50 rounded-xl p-5 mb-6">
      <div className="flex items-center gap-3">
        <div className="bg-green-100 p-3 rounded-full">
          <CheckCircle2 className="size-6 text-green-600" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-semibold text-green-800">Clean Record</h3>
          <p className="text-sm text-green-700">This facility has no complaint visits on record.</p>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function DaycareDetail({ daycare, userLocation, onClose, onConcierge }: DaycareDetailProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [expandedReports, setExpandedReports] = useState<Set<number>>(new Set());
  const [showAllReports, setShowAllReports] = useState(false);
  const [travelDriving, setTravelDriving] = useState<TravelInfo | null>(null);
  const [travelWalking, setTravelWalking] = useState<TravelInfo | null>(null);
  const [travelLoading, setTravelLoading] = useState(false);
  const [hours, setHours] = useState<string | null>(daycare.hours || null);
  const [hoursLoading, setHoursLoading] = useState(false);

  useEffect(() => {
    if (daycare.facilityNumber) {
      fetchReports();
    }
  }, [daycare.facilityNumber]);

  useEffect(() => {
    if (!userLocation || !daycare.lat || !daycare.lng) return;
    setTravelLoading(true);
    setTravelDriving(null);
    setTravelWalking(null);
    fetch(
      `${API_URL}/api/distance?originLat=${userLocation.lat}&originLng=${userLocation.lng}&destLat=${daycare.lat}&destLng=${daycare.lng}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setTravelDriving(data.driving);
          setTravelWalking(data.walking);
        }
      })
      .catch(() => {})
      .finally(() => setTravelLoading(false));
  }, [daycare.lat, daycare.lng, userLocation?.lat, userLocation?.lng]);

  useEffect(() => {
    if (daycare.hours || !daycare.id) return;
    setHoursLoading(true);
    const stateParam = daycare.stateCode ? `?state=${daycare.stateCode}` : '';
    fetch(`${API_URL}/api/daycares/${daycare.id}/hours${stateParam}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data?.hours) setHours(data.hours); })
      .catch(() => {})
      .finally(() => setHoursLoading(false));
  }, [daycare.id, daycare.hours, daycare.stateCode]);

  const fetchReports = async () => {
    if (!daycare.facilityNumber) return;

    setLoadingReports(true);
    setReportsError(null);

    try {
      const response = await fetch(
        `${API_URL}/api/facilities/${daycare.facilityNumber}/reports?limit=10`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch reports");
      }
      const data = await response.json();
      setReports(data);
    } catch (err) {
      setReportsError(err instanceof Error ? err.message : "Failed to load reports");
    } finally {
      setLoadingReports(false);
    }
  };

  const toggleReportExpanded = (index: number) => {
    setExpandedReports((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const complaintReports = reports.filter((r) => r.type === "complaint");
  const inspectionReports = reports.filter((r) => r.type === "inspection");
  const displayedReports = showAllReports ? reports : reports.slice(0, 3);

  return (
    <div className="bg-white h-full flex flex-col">
      {/* Header */}
      <header className="relative bg-teal-600 p-6 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors"
          aria-label="Close details"
        >
          <X className="size-5 text-white" aria-hidden="true" />
        </button>
        <h2 className="text-xl font-bold text-white mb-2 pr-12">{daycare.name}</h2>
        <address className="flex items-center gap-1 text-white/90 text-sm not-italic">
          <MapPin className="size-4" aria-hidden="true" />
          <span>{daycare.address}</span>
        </address>
        {daycare.facilityNumber && (
          <div className="mt-2 text-white/70 text-xs">Facility #{daycare.facilityNumber}</div>
        )}
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Quick Info */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <InfoCard icon={Phone} label="Phone" value={daycare.phone || "N/A"} />
          <InfoCard icon={Users} label="Capacity" value={`${daycare.capacity} children`} />
        </div>

        {/* Distance & Travel Time */}
        <div className="bg-teal-50 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-teal-700">Distance from your location</span>
            <span className="font-bold text-teal-700">{daycare.distance} miles</span>
          </div>
          {travelLoading && (
            <div className="flex items-center gap-2 text-sm text-teal-600">
              <Loader2 className="size-4 animate-spin" />
              <span>Calculating travel time...</span>
            </div>
          )}
          {!travelLoading && (travelDriving || travelWalking) && (
            <div className="flex gap-4 mt-1">
              {travelDriving && (
                <div className="flex items-center gap-2 text-sm text-teal-700">
                  <Car className="size-4" aria-hidden="true" />
                  <span className="font-medium">{travelDriving.duration}</span>
                </div>
              )}
              {travelWalking && (
                <div className="flex items-center gap-2 text-sm text-teal-700">
                  <Footprints className="size-4" aria-hidden="true" />
                  <span className="font-medium">{travelWalking.duration}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Facility Information */}
        <section className="bg-teal-50 rounded-xl p-5 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Building2 className="size-5 text-teal-600" aria-hidden="true" />
            Facility Information
          </h3>
          <div className="space-y-4">
            <FacilityInfoRow
              icon={Users}
              label="Facility Capacity"
              value={`${daycare.capacity} children`}
            />
            <FacilityInfoRow
              icon={Calendar}
              label="First Licensed"
              value={formatDate(daycare.firstLicensedDate)}
            />
            {(hours || hoursLoading) && (
              <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                <div className="p-2 rounded-lg bg-white">
                  <Clock className="size-4 text-teal-600" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-500 mb-1">Hours</p>
                  {hoursLoading ? (
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Loader2 className="size-3 animate-spin" />
                      <span>Loading hours...</span>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-900 space-y-0.5">
                      {compressHours(hours!).split("\n").map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Inspection History */}
        <section className="bg-gray-50 rounded-xl p-5 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <ClipboardCheck className="size-5 text-gray-700" aria-hidden="true" />
            Inspection History
          </h3>
          <div className="space-y-4">
            <FacilityInfoRow
              icon={Calendar}
              label="Last Inspection"
              value={formatDate(daycare.lastInspectionDate)}
              iconBgClass="bg-white"
              iconColorClass="text-gray-600"
            />
            <FacilityInfoRow
              icon={ClipboardCheck}
              label="Total Inspections"
              value={`${daycare.totalInspections} visits`}
              iconBgClass="bg-white"
              iconColorClass="text-gray-600"
            />
            <FacilityInfoRow
              icon={AlertCircle}
              label="Complaint Visits"
              value={
                daycare.totalComplaints === 0
                  ? "No complaints"
                  : `${daycare.totalComplaints} complaint${daycare.totalComplaints > 1 ? "s" : ""}`
              }
              iconBgClass={daycare.totalComplaints === 0 ? "bg-green-100" : "bg-amber-100"}
              iconColorClass={daycare.totalComplaints === 0 ? "text-green-600" : "text-amber-600"}
              valueColorClass={daycare.totalComplaints === 0 ? "text-green-700" : "text-amber-700"}
            />
          </div>
        </section>

        {/* Detailed Reports — CA only (MN has no public inspection API) */}
        {daycare.facilityNumber && daycare.stateCode !== 'MN' && (
          <section className="bg-amber-50 rounded-xl p-5 mb-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText className="size-5 text-amber-600" aria-hidden="true" />
              Inspection & Complaint Reports
              {daycare.facilityNumber && (
                <a
                  href={`${CDSS_BASE_URL}/${daycare.facilityNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto text-xs text-amber-700 hover:text-amber-800 flex items-center gap-1"
                >
                  View on CDSS <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              )}
            </h3>

            {loadingReports && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="size-6 text-amber-600 animate-spin" aria-hidden="true" />
                <span className="ml-2 text-sm text-gray-600">Loading reports...</span>
              </div>
            )}

            {reportsError && (
              <div className="text-center py-4 text-red-600 text-sm">
                {reportsError}
                <button
                  type="button"
                  onClick={fetchReports}
                  className="ml-2 underline hover:no-underline"
                >
                  Retry
                </button>
              </div>
            )}

            {!loadingReports && !reportsError && reports.length === 0 && (
              <p className="text-sm text-gray-600 text-center py-4">
                No detailed reports available. Reports from April 2015 onward are typically
                available.
              </p>
            )}

            {!loadingReports && reports.length > 0 && (
              <>
                <div className="flex gap-4 mb-4 text-sm">
                  <div className="flex items-center gap-1">
                    <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
                    <span>
                      {complaintReports.length} complaint report
                      {complaintReports.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ClipboardCheck className="size-4 text-gray-600" aria-hidden="true" />
                    <span>
                      {inspectionReports.length} inspection
                      {inspectionReports.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {displayedReports.map((report) => (
                    <ReportCard
                      key={report.index}
                      report={report}
                      isExpanded={expandedReports.has(report.index)}
                      onToggle={() => toggleReportExpanded(report.index)}
                    />
                  ))}
                </div>

                {reports.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReports(!showAllReports)}
                    className="mt-3 w-full text-center text-sm text-amber-700 hover:text-amber-800 font-medium"
                  >
                    {showAllReports ? "Show less" : `Show all ${reports.length} reports`}
                  </button>
                )}
              </>
            )}
          </section>
        )}

        {!daycare.facilityNumber && daycare.stateCode !== 'MN' && <CleanRecordBadge />}

        {/* News Monitoring */}
        <NewsSearch initialQuery={daycare.name} compact autoSearch={false} />
      </div>

      {/* Footer Actions */}
      <footer className="p-4 border-t border-gray-100 bg-white shrink-0">
        <div className="flex flex-col gap-3">
          {daycare.phone && (
            <a
              href={`tel:${daycare.phone}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-teal-700 transition-colors"
            >
              <Phone className="size-4" aria-hidden="true" />
              Call Childcare Center
            </a>
          )}
          <button
            type="button"
            onClick={onConcierge}
            className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 to-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:from-teal-600 hover:to-teal-700 transition-all shadow-md"
          >
            <Heart className="size-4" aria-hidden="true" />
            Let CareWayr Help You
          </button>
        </div>
      </footer>
    </div>
  );
}
