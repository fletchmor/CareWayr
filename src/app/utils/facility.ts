// Shared facility type utilities used across daycare-card, daycare-compare, and daycare-detail

export const FACILITY_TYPE_LABELS: Record<string, string> = {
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

export const formatFacilityType = (type: string): string =>
  FACILITY_TYPE_LABELS[type] ?? type;

export const getFacilityTypeStyle = (type: string): string => {
  const typeLower = type.toLowerCase();
  if (typeLower.includes("infant")) return FACILITY_TYPE_STYLES.infant;
  if (typeLower.includes("preschool")) return FACILITY_TYPE_STYLES.preschool;
  if (typeLower.includes("school")) return FACILITY_TYPE_STYLES.school;
  return FACILITY_TYPE_STYLES.default;
};

/** Formats MM/DD/YY or MM/DD/YYYY date strings for display */
export const formatDate = (dateString: string | null, monthFormat: "long" | "short" = "long"): string => {
  if (!dateString) return "N/A";
  const parts = dateString.split("/");
  if (parts.length === 3) {
    const [month, day, year] = parts;
    const fullYear = year.length === 2 ? (parseInt(year) > 50 ? `19${year}` : `20${year}`) : year;
    return new Date(`${fullYear}-${month}-${day}`).toLocaleDateString("en-US", {
      year: "numeric",
      month: monthFormat,
      day: "numeric",
    });
  }
  return dateString;
};
