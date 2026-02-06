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
} from "lucide-react";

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
}

export function EmployerBenefits({ lat, lng, radius = 50 }: EmployerBenefitsProps) {
  const [data, setData] = useState<CompanyBenefitsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCompany, setExpandedCompany] = useState<string | null>(null);
  const [filterOnSite, setFilterOnSite] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `${apiUrl}/api/companies/childcare-benefits?lat=${lat}&lng=${lng}&radius=${radius}`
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
  }, [lat, lng, radius, apiUrl]);

  const toggleCompany = (name: string) => {
    setExpandedCompany(expandedCompany === name ? null : name);
  };

  const filteredCompanies = data?.companies.filter(
    (c) => !filterOnSite || c.benefits.onSiteDaycare
  );

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="size-8 text-teal-600 animate-spin mb-3" />
          <p className="text-gray-600">Finding employers with childcare benefits...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-red-700">
        <p className="font-medium">Error loading employer data</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  if (!data || data.companies.length === 0) {
    return (
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-8 text-center">
        <Building2 className="size-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-600">No employers with childcare benefits found in this area.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-4">
          <div className="flex items-center gap-2 text-teal-700 mb-1">
            <Building2 className="size-5" />
            <span className="text-sm font-medium">Companies</span>
          </div>
          <p className="text-2xl font-bold text-teal-900">{data.summary.totalCompanies}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4">
          <div className="flex items-center gap-2 text-purple-700 mb-1">
            <Baby className="size-5" />
            <span className="text-sm font-medium">On-Site Daycare</span>
          </div>
          <p className="text-2xl font-bold text-purple-900">{data.summary.withOnSiteDaycare}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4">
          <div className="flex items-center gap-2 text-blue-700 mb-1">
            <Clock className="size-5" />
            <span className="text-sm font-medium">Backup Care</span>
          </div>
          <p className="text-2xl font-bold text-blue-900">{data.summary.withBackupCare}</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4">
          <div className="flex items-center gap-2 text-green-700 mb-1">
            <DollarSign className="size-5" />
            <span className="text-sm font-medium">Childcare Subsidy</span>
          </div>
          <p className="text-2xl font-bold text-green-900">{data.summary.withChildcareSubsidy}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setFilterOnSite(!filterOnSite)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            filterOnSite
              ? "bg-purple-100 text-purple-700 border-2 border-purple-300"
              : "bg-gray-100 text-gray-600 border-2 border-transparent hover:bg-gray-200"
          }`}
        >
          <Baby className="size-4 inline mr-2" />
          On-Site Daycare Only
        </button>
        <span className="text-sm text-gray-500">
          Showing {filteredCompanies?.length} of {data.companies.length} companies
        </span>
      </div>

      {/* Company List */}
      <div className="space-y-3">
        {filteredCompanies?.map((company) => (
          <div
            key={company.name}
            className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-teal-300 transition-colors"
          >
            {/* Company Header */}
            <button
              onClick={() => toggleCompany(company.name)}
              className="w-full p-4 flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-4">
                <div className="bg-gray-100 rounded-lg p-3">
                  <Building2 className="size-6 text-gray-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{company.name}</h3>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" />
                      {company.city}
                    </span>
                    <span>•</span>
                    <span>{company.distance} miles</span>
                    <span>•</span>
                    <span className="text-gray-600">{company.industry}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Quick benefit badges */}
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
                {expandedCompany === company.name ? (
                  <ChevronUp className="size-5 text-gray-400" />
                ) : (
                  <ChevronDown className="size-5 text-gray-400" />
                )}
              </div>
            </button>

            {/* Expanded Details */}
            {expandedCompany === company.name && (
              <div className="px-4 pb-4 border-t border-gray-100">
                <p className="text-gray-600 mt-4 mb-4">{company.description}</p>

                {/* Benefits Grid */}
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
                    <Heart className="size-4 text-pink-600" />
                    <span className="text-sm">
                      <span className="text-gray-600">Parental Leave:</span>{" "}
                      <span className="font-medium text-pink-700">{company.benefits.parentalLeave}</span>
                    </span>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-sm text-gray-500">
                    {company.employees} employees
                  </span>
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 text-sm font-medium"
                  >
                    View Benefits Page
                    <ExternalLink className="size-4" />
                  </a>
                </div>
              </div>
            )}
          </div>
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

// Helper component for benefit items
function BenefitItem({
  icon,
  label,
  available,
}: {
  icon: React.ReactNode;
  label: string;
  available: boolean;
}) {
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
        <CheckCircle className="size-4 text-green-500 ml-auto" />
      ) : (
        <XCircle className="size-4 text-gray-300 ml-auto" />
      )}
    </div>
  );
}
