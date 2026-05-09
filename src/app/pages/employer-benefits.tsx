import { useState, useEffect } from "react";
import {
  Building2,
  Baby,
  Clock,
  DollarSign,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
  Briefcase,
  Heart,
  CheckCircle,
  XCircle,
  Search,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface CompanyBenefits {
  backupCare: boolean;
  childcareSubsidy: boolean;
  flexibleSchedule: boolean;
  onSiteDaycare: boolean;
  dependentCareFSA: boolean;
  parentalLeave: string;
}

interface Company {
  name: string;
  shortName: string;
  location: { lat: number; lng: number };
  city: string;
  industry: string;
  employees: string;
  benefits: CompanyBenefits;
  description: string;
  website: string;
  distance: number;
}

interface CompanyBenefitsResponse {
  summary: {
    totalCompanies: number;
    withOnSiteDaycare: number;
    withBackupCare: number;
    withChildcareSubsidy: number;
  };
  companies: Company[];
  searchLocation: { lat: number; lng: number };
  radiusMiles: number;
}

interface EmployerBenefitsProps {
  lat: number;
  lng: number;
  radius?: number;
  initialSearch?: string;
}

interface BenefitItemProps {
  icon: React.ReactNode;
  label: string;
  available: boolean;
}

// =============================================================================
// Constants
// =============================================================================

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const SUMMARY_CARDS = [
  { key: "totalCompanies", icon: Building2, label: "Companies", color: "teal" },
  { key: "withOnSiteDaycare", icon: Baby, label: "On-Site Daycare", color: "purple" },
  { key: "withBackupCare", icon: Clock, label: "Backup Care", color: "blue" },
  { key: "withChildcareSubsidy", icon: DollarSign, label: "Childcare Subsidy", color: "green" },
] as const;

const COLOR_CLASSES = {
  teal: "from-teal-50 to-teal-100 text-teal-700 text-teal-900",
  purple: "from-purple-50 to-purple-100 text-purple-700 text-purple-900",
  blue: "from-blue-50 to-blue-100 text-blue-700 text-blue-900",
  green: "from-green-50 to-green-100 text-green-700 text-green-900",
} as const;

// =============================================================================
// Sub-Components
// =============================================================================

function LoadingState() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-8">
      <div className="flex flex-col items-center justify-center">
        <Loader2 className="size-8 text-teal-600 animate-spin mb-3" aria-hidden="true" />
        <p className="text-gray-600">Finding employers with childcare benefits...</p>
      </div>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-red-700">
      <p className="font-medium">Error loading employer data</p>
      <p className="text-sm mt-1">{message}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-8 text-center">
      <Building2 className="size-12 text-gray-400 mx-auto mb-3" aria-hidden="true" />
      <p className="text-gray-600">No employers with childcare benefits found in this area.</p>
    </div>
  );
}

interface SummaryCardProps {
  icon: typeof Building2;
  label: string;
  value: number;
  color: keyof typeof COLOR_CLASSES;
}

function SummaryCard({ icon: Icon, label, value, color }: SummaryCardProps) {
  const colorClass = COLOR_CLASSES[color];
  return (
    <div className={`bg-gradient-to-br ${colorClass.split(" ")[0]} ${colorClass.split(" ")[1]} rounded-xl p-4`}>
      <div className={`flex items-center gap-2 ${colorClass.split(" ")[2]} mb-1`}>
        <Icon className="size-5" aria-hidden="true" />
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${colorClass.split(" ")[3]}`}>{value}</p>
    </div>
  );
}

function BenefitItem({ icon, label, available }: BenefitItemProps) {
  return (
    <div
      className={`flex items-center gap-2 p-2 rounded-lg ${
        available ? "bg-green-50" : "bg-gray-50"
      }`}
    >
      <span className={available ? "text-green-600" : "text-gray-400"}>{icon}</span>
      <span className={`text-sm ${available ? "text-green-700" : "text-gray-500"}`}>
        {label}
      </span>
      {available ? (
        <CheckCircle className="size-4 text-green-500 ml-auto" aria-hidden="true" />
      ) : (
        <XCircle className="size-4 text-gray-300 ml-auto" aria-hidden="true" />
      )}
    </div>
  );
}

interface CompanyCardProps {
  company: Company;
  isExpanded: boolean;
  onToggle: () => void;
}

function CompanyCard({ company, isExpanded, onToggle }: CompanyCardProps) {
  return (
    <article className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-teal-300 transition-colors">
      <button
        type="button"
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between text-left"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-4">
          <div className="bg-gray-100 rounded-lg p-3">
            <Building2 className="size-6 text-gray-600" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{company.name}</h3>
            <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
              <span className="flex items-center gap-1">
                <MapPin className="size-3" aria-hidden="true" />
                {company.city}
              </span>
              <span aria-hidden="true">•</span>
              <span>{company.distance} miles</span>
              <span aria-hidden="true">•</span>
              <span className="text-gray-600">{company.industry}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2">
            {company.benefits.onSiteDaycare && (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                On-Site Daycare
              </span>
            )}
            {company.benefits.backupCare && (
              <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                Backup Care
              </span>
            )}
            {company.benefits.childcareSubsidy && (
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                Subsidy
              </span>
            )}
          </div>
          {isExpanded ? (
            <ChevronUp className="size-5 text-gray-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-5 text-gray-400" aria-hidden="true" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 border-t border-gray-100">
          <p className="text-gray-600 mt-4 mb-4">{company.description}</p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
            <BenefitItem
              icon={<Baby className="size-4" />}
              label="On-Site Daycare"
              available={company.benefits.onSiteDaycare}
            />
            <BenefitItem
              icon={<Clock className="size-4" />}
              label="Backup Care"
              available={company.benefits.backupCare}
            />
            <BenefitItem
              icon={<DollarSign className="size-4" />}
              label="Childcare Subsidy"
              available={company.benefits.childcareSubsidy}
            />
            <BenefitItem
              icon={<Calendar className="size-4" />}
              label="Flexible Schedule"
              available={company.benefits.flexibleSchedule}
            />
            <BenefitItem
              icon={<Briefcase className="size-4" />}
              label="Dependent Care FSA"
              available={company.benefits.dependentCareFSA}
            />
            <div className="flex items-center gap-2 p-2 rounded-lg bg-pink-50">
              <Heart className="size-4 text-pink-600" aria-hidden="true" />
              <span className="text-sm">
                <span className="text-gray-600">Parental Leave:</span>{" "}
                <span className="font-medium text-pink-700">{company.benefits.parentalLeave}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">{company.employees} employees</span>
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 text-sm font-medium"
            >
              View Benefits Page
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </article>
  );
}

interface FilterButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function FilterButton({ active, onClick, children }: FilterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        active
          ? "bg-purple-100 text-purple-700 border-2 border-purple-300"
          : "bg-gray-100 text-gray-600 border-2 border-transparent hover:bg-gray-200"
      }`}
    >
      {children}
    </button>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function EmployerBenefits({ lat, lng, radius = 50, initialSearch }: EmployerBenefitsProps) {
  const [data, setData] = useState<CompanyBenefitsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCompany, setExpandedCompany] = useState<string | null>(null);
  const [filterOnSite, setFilterOnSite] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch ?? "");

  useEffect(() => {
    if (!initialSearch || !data) return;
    const match = data.companies.find(
      (c) => c.name.toLowerCase().includes(initialSearch.toLowerCase())
    );
    if (match) setExpandedCompany(match.name);
  }, [initialSearch, data]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `${API_URL}/api/companies/childcare-benefits?lat=${lat}&lng=${lng}&radius=${radius}`
        );
        if (!response.ok) throw new Error("Failed to fetch company data");
        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [lat, lng, radius]);

  const toggleCompany = (name: string) => {
    setExpandedCompany(expandedCompany === name ? null : name);
  };

  const filteredCompanies = data?.companies.filter((c) => {
    if (filterOnSite && !c.benefits.onSiteDaycare) return false;
    if (searchQuery && !c.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (!data || data.companies.length === 0) return <EmptyState />;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {SUMMARY_CARDS.map((card) => (
          <SummaryCard
            key={card.key}
            icon={card.icon}
            label={card.label}
            value={data.summary[card.key]}
            color={card.color}
          />
        ))}
      </div>

      {/* Search + Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" aria-hidden="true" />
          <label htmlFor="employer-search" className="sr-only">Search by employer name</label>
          <input
            id="employer-search"
            type="text"
            placeholder="Search by employer name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center gap-4">
          <FilterButton active={filterOnSite} onClick={() => setFilterOnSite(!filterOnSite)}>
            <Baby className="size-4 inline mr-2" aria-hidden="true" />
            On-Site Daycare Only
          </FilterButton>
          <span className="text-sm text-gray-500">
            Showing {filteredCompanies?.length} of {data.companies.length} companies
          </span>
        </div>
      </div>

      {/* Company List */}
      <div className="space-y-3 min-h-[50vh]">
        {filteredCompanies?.map((company) => (
          <CompanyCard
            key={company.name}
            company={company}
            isExpanded={expandedCompany === company.name}
            onToggle={() => toggleCompany(company.name)}
          />
        ))}
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-gray-500 text-center mt-6">
        Benefits information is compiled from public sources and company career pages.
        Please verify directly with employers for the most current information.
      </p>
    </div>
  );
}
