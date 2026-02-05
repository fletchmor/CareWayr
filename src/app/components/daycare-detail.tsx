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
} from "lucide-react";
import type { Daycare } from "./daycare-card";
import { NewsSearch } from "./news-search";

interface Report {
  index: number;
  type: "complaint" | "inspection";
  date: string | null;
  outcome: "Substantiated" | "Unsubstantiated" | "Inconclusive" | null;
  allegations: string[];
  findings: string | null;
  findingsTruncated?: boolean;
  deficiencies: Array<{
    type: string;
    dueDate: string;
    citation: string;
    description: string;
  }>;
  narrative: string | null;
  narrativeTruncated?: boolean;
}

interface DaycareDetailProps {
  daycare: Daycare;
  onClose: () => void;
  onConcierge?: () => void;
}

export function DaycareDetail({ daycare, onClose, onConcierge }: DaycareDetailProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [expandedReports, setExpandedReports] = useState<Set<number>>(new Set());
  const [showAllReports, setShowAllReports] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";

  useEffect(() => {
    if (daycare.facilityNumber && daycare.totalComplaints > 0) {
      fetchReports();
    }
  }, [daycare.facilityNumber]);

  const fetchReports = async () => {
    if (!daycare.facilityNumber) return;

    setLoadingReports(true);
    setReportsError(null);

    try {
      const response = await fetch(
        `${apiUrl}/api/facilities/${daycare.facilityNumber}/reports?limit=10`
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

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    // Handle MM/DD/YY or MM/DD/YYYY format from API
    const parts = dateString.split("/");
    if (parts.length === 3) {
      const [month, day, year] = parts;
      const fullYear = year.length === 2
        ? (parseInt(year) > 50 ? `19${year}` : `20${year}`)
        : year;
      return new Date(`${fullYear}-${month}-${day}`).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
    return dateString;
  };

  const toggleReportExpanded = (index: number) => {
    setExpandedReports(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const getOutcomeIcon = (outcome: Report["outcome"]) => {
    switch (outcome) {
      case "Substantiated":
        return <AlertTriangle className="size-4 text-red-500" />;
      case "Unsubstantiated":
        return <CheckCircle2 className="size-4 text-green-500" />;
      case "Inconclusive":
        return <XCircle className="size-4 text-amber-500" />;
      default:
        return null;
    }
  };

  const getOutcomeColor = (outcome: Report["outcome"]) => {
    switch (outcome) {
      case "Substantiated":
        return "text-red-700 bg-red-50";
      case "Unsubstantiated":
        return "text-green-700 bg-green-50";
      case "Inconclusive":
        return "text-amber-700 bg-amber-50";
      default:
        return "text-gray-700 bg-gray-50";
    }
  };

  const complaintReports = reports.filter(r => r.type === "complaint");
  const inspectionReports = reports.filter(r => r.type === "inspection");
  const displayedReports = showAllReports ? reports : reports.slice(0, 3);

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
        {daycare.facilityNumber && (
          <div className="mt-2 text-white/70 text-xs">
            Facility #{daycare.facilityNumber}
          </div>
        )}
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
        <div className="bg-gray-50 rounded-xl p-5 mb-6">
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
                  <p className="text-sm text-gray-500">Complaint Visits</p>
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

        {/* Detailed Reports Section */}
        {daycare.totalComplaints > 0 && (
          <div className="bg-amber-50 rounded-xl p-5 mb-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText className="size-5 text-amber-600" />
              Inspection & Complaint Reports
              {daycare.facilityNumber && (
                <a
                  href={`https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/${daycare.facilityNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto text-xs text-amber-700 hover:text-amber-800 flex items-center gap-1"
                >
                  View on CDSS <ExternalLink className="size-3" />
                </a>
              )}
            </h3>

            {loadingReports && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="size-6 text-amber-600 animate-spin" />
                <span className="ml-2 text-sm text-gray-600">Loading reports...</span>
              </div>
            )}

            {reportsError && (
              <div className="text-center py-4 text-red-600 text-sm">
                {reportsError}
                <button
                  onClick={fetchReports}
                  className="ml-2 underline hover:no-underline"
                >
                  Retry
                </button>
              </div>
            )}

            {!loadingReports && !reportsError && reports.length === 0 && (
              <p className="text-sm text-gray-600 text-center py-4">
                No detailed reports available. Reports from April 2015 onward are typically available.
              </p>
            )}

            {!loadingReports && reports.length > 0 && (
              <>
                {/* Summary */}
                <div className="flex gap-4 mb-4 text-sm">
                  <div className="flex items-center gap-1">
                    <AlertTriangle className="size-4 text-amber-600" />
                    <span>{complaintReports.length} complaint report{complaintReports.length !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ClipboardCheck className="size-4 text-gray-600" />
                    <span>{inspectionReports.length} inspection{inspectionReports.length !== 1 ? "s" : ""}</span>
                  </div>
                </div>

                {/* Report List */}
                <div className="space-y-3">
                  {displayedReports.map((report) => (
                    <div
                      key={report.index}
                      className="bg-white rounded-lg border border-amber-200 overflow-hidden"
                    >
                      <button
                        onClick={() => toggleReportExpanded(report.index)}
                        className="w-full p-3 flex items-center justify-between text-left hover:bg-amber-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {report.type === "complaint" ? (
                            <AlertTriangle className="size-4 text-amber-600 shrink-0" />
                          ) : (
                            <ClipboardCheck className="size-4 text-gray-600 shrink-0" />
                          )}
                          <div>
                            <p className="font-medium text-gray-900 text-sm">
                              {report.type === "complaint" ? "Complaint Investigation" : "Facility Inspection"}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(report.date)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {report.outcome && (
                            <span className={`px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 ${getOutcomeColor(report.outcome)}`}>
                              {getOutcomeIcon(report.outcome)}
                              {report.outcome}
                            </span>
                          )}
                          {expandedReports.has(report.index) ? (
                            <ChevronUp className="size-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="size-4 text-gray-400" />
                          )}
                        </div>
                      </button>

                      {expandedReports.has(report.index) && (
                        <div className="px-3 pb-3 border-t border-amber-100">
                          {/* Allegations */}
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

                          {/* Findings */}
                          {report.findings && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-gray-700 mb-1">Findings:</p>
                              <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded whitespace-pre-wrap">
                                {report.findings}
                                {report.findingsTruncated && (
                                  <span className="text-amber-600 italic"> [View full report on CDSS for complete details]</span>
                                )}
                              </p>
                            </div>
                          )}

                          {/* Narrative (for inspections) */}
                          {report.narrative && !report.findings && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-gray-700 mb-1">Narrative:</p>
                              <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded whitespace-pre-wrap">
                                {report.narrative}
                                {report.narrativeTruncated && (
                                  <span className="text-amber-600 italic"> [View full report on CDSS for complete details]</span>
                                )}
                              </p>
                            </div>
                          )}

                          {/* Deficiencies */}
                          {report.deficiencies.length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-gray-700 mb-1">
                                Deficiencies ({report.deficiencies.length}):
                              </p>
                              <div className="space-y-2">
                                {report.deficiencies.map((def, i) => (
                                  <div key={i} className="text-sm bg-red-50 p-2 rounded border border-red-100">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                                        def.type === "Type A" ? "bg-red-200 text-red-800" : "bg-amber-200 text-amber-800"
                                      }`}>
                                        {def.type}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        Citation: {def.citation}
                                      </span>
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
                  ))}
                </div>

                {/* Show More/Less */}
                {reports.length > 3 && (
                  <button
                    onClick={() => setShowAllReports(!showAllReports)}
                    className="mt-3 w-full text-center text-sm text-amber-700 hover:text-amber-800 font-medium"
                  >
                    {showAllReports ? "Show less" : `Show all ${reports.length} reports`}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {/* No Complaints Badge */}
        {daycare.totalComplaints === 0 && (
          <div className="bg-green-50 rounded-xl p-5 mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-full">
                <CheckCircle2 className="size-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-green-800">Clean Record</h3>
                <p className="text-sm text-green-700">
                  This facility has no complaint visits on record.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* News Monitoring Section */}
        <NewsSearch initialQuery={daycare.name} compact autoSearch={false} />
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
            onClick={onConcierge}
            className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 to-teal-600 text-white py-3 px-4 rounded-xl font-medium hover:from-teal-600 hover:to-teal-700 transition-all shadow-md"
          >
            <Heart className="size-4" />
            Let Carefullycare Help You
          </button>
        </div>
      </div>
    </div>
  );
}
