import { useState, useEffect, useRef, useMemo, Component, type ReactNode } from "react";
import { ArrowLeft, Search, MapPin, SlidersHorizontal, X, Loader2, Building2, Car, Footprints, Star, AlertTriangle } from "lucide-react";
import { DaycareCard, type Daycare } from "@/app/components/daycare-card";
import { DaycareDetail, prefetchDaycareHours } from "@/app/components/daycare-detail";
import { LandingPage } from "@/app/pages/landing-page";
import { NeedsForm, type CareNeeds } from "@/app/pages/needs-form";
import { DaycareMap, type Workplace, type EmployerCompany } from "@/app/components/daycare-map";
import { DaycareCompare } from "@/app/components/daycare-compare";
import { AboutPage } from "@/app/pages/about-page";
import { ConciergePage } from "@/app/pages/concierge-page";
import { EmployerBenefits } from "@/app/pages/employer-benefits";
import { NewsPage } from "@/app/pages/news-page";

const LIVERMORE_DEFAULT = { lat: 37.68058, lng: -121.76437 };

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[CareWayr] render error:", error.message, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 bg-white z-[9999] flex flex-col items-center justify-center p-8 text-center">
          <p className="font-bold text-red-600 mb-2">Render error — tap to retry</p>
          <p className="text-xs text-gray-500 font-mono break-all mb-6">{this.state.error.message}</p>
          <button
            className="px-6 py-3 bg-teal-600 text-white rounded-xl font-semibold"
            onClick={() => this.setState({ error: null })}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

type AppView = "landing" | "needs-form" | "search" | "about" | "concierge" | "employer-benefits" | "news";

interface Filters {
  maxDistance: number;
  facilityTypes: string[];
}

const CA_FACILITY_TYPES = [
  { id: "INFANT CENTER", label: "Infant Center", color: "pink" },
  { id: "DAY CARE CENTER", label: "Day Care Center", color: "teal" },
  { id: "SCHOOL AGE DAY CARE CENTER", label: "School Age Center", color: "blue" },
  { id: "SINGLE LICENSED CHILD CARE CENTER", label: "Child Care Center", color: "purple" },
];

const MN_FACILITY_TYPES = [
  { id: "Child Care Center", label: "Child Care Center", color: "teal" },
  { id: "Certified Child Care Center", label: "Certified Child Care Center", color: "blue" },
];

const WA_FACILITY_TYPES = [
  { id: "CHILD CARE CENTER", label: "Child Care Center", color: "teal" },
  { id: "SCHOOL-AGE PROGRAM", label: "School-Age Program", color: "blue" },
  { id: "OUTDOOR NATURE BASED PROGRAM", label: "Outdoor Nature Based", color: "green" },
];

// States where we have curated facility-type chips + care-type → facility-type mapping.
// For all other states, type filtering is disabled (show all active centers).
const TYPED_STATES = new Set(["CA", "MN", "WA"]);

// Maps needs-form care type IDs to DB facility type values (includes both CA and MN type names)
const CARE_TYPE_TO_FACILITY_TYPES: Record<string, string[]> = {
  "daycare":           ["DAY CARE CENTER", "Child Care Center", "Certified Child Care Center", "CHILD CARE CENTER"],
  "preschool":         ["DAY CARE CENTER", "INFANT CENTER", "Child Care Center", "Certified Child Care Center", "CHILD CARE CENTER"],
  "school-age":        ["SCHOOL AGE DAY CARE CENTER", "Child Care Center", "Certified Child Care Center", "SCHOOL-AGE PROGRAM"],
  "childcare-center":  ["SINGLE LICENSED CHILD CARE CENTER", "Child Care Center", "Certified Child Care Center", "CHILD CARE CENTER"],
  "after-school":      ["SCHOOL AGE DAY CARE CENTER", "Child Care Center", "SCHOOL-AGE PROGRAM"],
  "before-school":     ["SCHOOL AGE DAY CARE CENTER", "Child Care Center", "SCHOOL-AGE PROGRAM"],
  "overnight-care":    [],
  "drop-in":           [],
};

interface MapToggleButtonProps {
  active: boolean;
  activeClass: string;
  icon: ReactNode;
  label: string;
  title: string;
  onClick: () => void;
}

function MapToggleButton({ active, activeClass, icon, label, title, onClick }: MapToggleButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${active ? activeClass : "bg-gray-100 text-gray-500"}`}
      title={title}
    >
      {icon}
      {label}
    </button>
  );
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>("landing");
  const [careNeeds, setCareNeeds] = useState<CareNeeds | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDaycare, setSelectedDaycare] = useState<Daycare | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    maxDistance: 15,
    facilityTypes: [],
  });
  const [pinnedDaycare, setPinnedDaycare] = useState<Daycare | null>(null);
  const [comparedDaycares, setComparedDaycares] = useState<Daycare[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [showDaycarePins, setShowDaycarePins] = useState(true);
  const [showWorkplacePins, setShowWorkplacePins] = useState(false);
  const [showEmployerBenefitsPins, setShowEmployerBenefitsPins] = useState(false);
  const [showOnSiteDaycarePins, setShowOnSiteDaycarePins] = useState(false);
  const [selectedEmployerName, setSelectedEmployerName] = useState<string | null>(null);
  const [employerBenefitsPreviousView, setEmployerBenefitsPreviousView] = useState<AppView>("landing");
  const [conciergePreviousView, setConciergePreviousView] = useState<AppView>("landing");
  const [ebLocationInput, setEbLocationInput] = useState("");
  const [ebLocation, setEbLocation] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [ebLocationLoading, setEbLocationLoading] = useState(false);
  const [ebLocationError, setEbLocationError] = useState<string | null>(null);
  const [ebSuggestions, setEbSuggestions] = useState<Array<{ label: string; lat: number; lng: number; state: string }>>([]);
  const [ebShowSuggestions, setEbShowSuggestions] = useState(false);
  const ebContainerRef = useRef<HTMLDivElement>(null);
  const ebAbortRef = useRef<AbortController | null>(null);
  const [inspectionDisclaimerDismissed, setInspectionDisclaimerDismissed] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const mobileReturnTab = useRef<"list" | "map">("list");

  // API state
  const [daycares, setDaycares] = useState<Daycare[]>([]);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);
  const [employerBenefits, setEmployerBenefits] = useState<EmployerCompany[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derive user location from care needs, fallback to Livermore
  const primaryLocation = careNeeds?.locations?.[0];
  const userLocation = useMemo(
    () => primaryLocation
      ? { lat: primaryLocation.lat, lng: primaryLocation.lng }
      : LIVERMORE_DEFAULT,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [primaryLocation?.lat, primaryLocation?.lng]
  );
  const locationLabel = !careNeeds?.locations?.length
    ? "Livermore, CA"
    : careNeeds.locations.length === 1
      ? careNeeds.locations[0].label
      : careNeeds.locations.map((l) => l.name).join(" & ");
  const locationState = primaryLocation?.state ?? "CA";
  const userLocations = careNeeds?.locations?.map((l) => ({ lat: l.lat, lng: l.lng, name: l.name }))
    ?? [{ lat: LIVERMORE_DEFAULT.lat, lng: LIVERMORE_DEFAULT.lng, name: "Your Location" }];
  const locationsKey = userLocations.map((l) => `${l.lat},${l.lng}`).join("|");

  // Always-current scroll position tracked synchronously via scroll listener
  const currentScrollY = useRef(0);
  const landingScrollY = useRef(0);
  useEffect(() => {
    const onScroll = () => { currentScrollY.current = window.scrollY; };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sync currentView with browser history so back/forward work
  const isInitialMount = useRef(true);
  const isPoppingRef = useRef(false);
  const restoredScrollY = useRef<number | null>(null);
  useEffect(() => {
    if (isInitialMount.current) {
      window.history.replaceState({ view: currentView }, '');
      isInitialMount.current = false;
      return;
    }
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }
    // Forward navigation: stamp the pre-render scroll (from ref) onto outgoing entry, push new entry, scroll to top
    window.history.replaceState({ ...window.history.state, scrollY: currentScrollY.current }, '');
    window.history.pushState({ view: currentView }, '');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentView]);
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.view) {
        isPoppingRef.current = true;
        restoredScrollY.current = typeof event.state.scrollY === 'number' ? event.state.scrollY : 0;
        setCurrentView(event.state.view as AppView);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  // Restore scroll after a popstate view change
  useEffect(() => {
    if (restoredScrollY.current !== null) {
      const y = restoredScrollY.current;
      restoredScrollY.current = null;
      const id = setTimeout(() => window.scrollTo({ top: y, behavior: 'instant' }), 50);
      return () => clearTimeout(id);
    }
  }, [currentView]);

  // Reset employer benefits location search when leaving that page
  useEffect(() => {
    if (currentView !== "employer-benefits") {
      setEbLocationInput("");
      setEbLocation(null);
      setEbLocationError(null);
      setEbSuggestions([]);
      setEbShowSuggestions(false);
    }
  }, [currentView]);

  // Close EB suggestion dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ebContainerRef.current && !ebContainerRef.current.contains(e.target as Node)) {
        setEbShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced EB location suggestion fetch
  useEffect(() => {
    if (ebLocationInput.trim().length < 2) { setEbSuggestions([]); return; }
    const timer = setTimeout(() => {
      if (ebAbortRef.current) ebAbortRef.current.abort();
      ebAbortRef.current = new AbortController();
      fetch(`${API_URL}/api/geocode/suggest?q=${encodeURIComponent(ebLocationInput)}`, { signal: ebAbortRef.current.signal })
        .then(r => r.ok ? r.json() : [])
        .then(data => { setEbSuggestions(data); setEbShowSuggestions(data.length > 0); })
        .catch(err => { if (err.name !== 'AbortError') setEbSuggestions([]); });
    }, 300);
    return () => clearTimeout(timer);
  }, [ebLocationInput]);

  // Debounce maxDistance so rapid slider movement doesn't flood the server
  const [debouncedMaxDistance, setDebouncedMaxDistance] = useState(filters.maxDistance);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedMaxDistance(filters.maxDistance), 500);
    return () => clearTimeout(timer);
  }, [filters.maxDistance]);

  // Fetch daycares when search view is shown or filters change
  useEffect(() => {
    if (currentView !== "search") return;

    const fetchDaycares = async () => {
      setLoading(true);
      setError(null);
      setCommutePolyline(null);
      try {
        const locs = careNeeds?.locations?.length
          ? careNeeds.locations
          : [{ lat: LIVERMORE_DEFAULT.lat, lng: LIVERMORE_DEFAULT.lng, state: "CA" }];

        if (locs.length === 2) {
          // Commute mode: search along route between home and work
          const [home, work] = locs;
          const state = home.state ?? "CA";
          const res = await fetch(
            `${API_URL}/api/daycares/commute?lat1=${home.lat}&lng1=${home.lng}&lat2=${work.lat}&lng2=${work.lng}&state=${state}`
          );
          if (!res.ok) throw new Error("Failed to fetch commute daycares");
          const data = await res.json();
          setDaycares(data.daycares ?? []);
          setCommutePolyline(data.routePolyline ?? null);
        } else {
          // Standard mode: search radius around each location
          const results = await Promise.all(
            locs.map((loc) =>
              fetch(
                `${API_URL}/api/daycares?lat=${loc.lat}&lng=${loc.lng}&radius=${debouncedMaxDistance}&limit=5000&state=${loc.state ?? "CA"}`
              ).then((r) => (r.ok ? r.json() : []))
            )
          );
          const merged = new Map<string, Daycare>();
          for (const batch of results) {
            for (const dc of batch) {
              if (!merged.has(dc.id) || dc.distance < merged.get(dc.id)!.distance) {
                merged.set(dc.id, dc);
              }
            }
          }
          setDaycares([...merged.values()].sort((a, b) => a.distance - b.distance));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchDaycares();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, debouncedMaxDistance, locationsKey]);

  // Fetch workplaces when search view is shown or location changes
  useEffect(() => {
    if (currentView !== "search") return;

    const fetchWorkplaces = async (retries = 3) => {
      for (let attempt = 1; attempt <= retries; attempt++) {
        try {
          const response = await fetch(
            `${API_URL}/api/workplaces?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=${debouncedMaxDistance}`
          );
          if (!response.ok) {
            throw new Error("Failed to fetch workplaces");
          }
          const data = await response.json();
          if (Array.isArray(data)) {
            setWorkplaces(data);
            return;
          }
        } catch (err) {
          console.error(`Workplace fetch attempt ${attempt} failed:`, err);
          if (attempt < retries) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt)); // Exponential backoff
          }
        }
      }
    };

    fetchWorkplaces();
  }, [currentView, userLocation.lat, userLocation.lng, debouncedMaxDistance]);

  // Fetch employer benefits when search view is shown or location changes
  useEffect(() => {
    if (currentView !== "search") return;

    const fetchEmployerBenefits = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/companies/childcare-benefits?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=${debouncedMaxDistance}`
        );
        if (!response.ok) return;
        const data = await response.json();
        if (data.companies) {
          setEmployerBenefits(data.companies);
        }
      } catch (err) {
        console.error("Failed to fetch employer benefits:", err);
      }
    };

    fetchEmployerBenefits();
  }, [currentView, userLocation.lat, userLocation.lng, debouncedMaxDistance]);

  // Scroll to pinned daycare in the list after the detail modal closes.
  // Guards: (1) skip when map tab is active — element is display:none, iOS Safari
  //         would scroll document.body off-screen instead of the container.
  //         (2) skip while the detail modal is open — same iOS body-scroll risk,
  //         and we want the scroll to happen *after* the user returns to the list.
  useEffect(() => {
    if (pinnedDaycare && mobileView !== "map" && !selectedDaycare) {
      const element = document.getElementById(`daycare-${pinnedDaycare.id}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [pinnedDaycare, mobileView, selectedDaycare]);

  // Commute corridor polyline (home → work route, shown when 2 locations)
  const [commutePolyline, setCommutePolyline] = useState<string | null>(null);
  const isCommuteMode = (careNeeds?.locations?.length ?? 0) === 2;

  // Fetch travel time and route for pinned daycare
  const [pinnedTravel, setPinnedTravel] = useState<{ driving?: string; walking?: string } | null>(null);
  const [pinnedTravelLoading, setPinnedTravelLoading] = useState(false);
  const [routePolyline, setRoutePolyline] = useState<string | null>(null);

  useEffect(() => {
    if (!pinnedDaycare) {
      setPinnedTravel(null);
      setRoutePolyline(null);
      return;
    }
    setPinnedTravelLoading(true);
    setPinnedTravel(null);
    setRoutePolyline(null);
    fetch(
      `${API_URL}/api/distance?originLat=${userLocation.lat}&originLng=${userLocation.lng}&destLat=${pinnedDaycare.lat}&destLng=${pinnedDaycare.lng}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setPinnedTravel({
            driving: data.driving?.duration,
            walking: data.walking?.duration,
          });
          setRoutePolyline(data.routePolyline || null);
        }
      })
      .catch(() => {})
      .finally(() => setPinnedTravelLoading(false));
  }, [pinnedDaycare?.id, userLocation.lat, userLocation.lng]);

  // Filter daycares by search query and type (client-side filtering)
  const filteredDaycares = useMemo(() => daycares.filter(daycare => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!daycare.name.toLowerCase().includes(query) && !daycare.address.toLowerCase().includes(query)) {
        return false;
      }
    }
    // Facility type filter — exclude non-matching centers when filter is active
    if (filters.facilityTypes.length > 0) {
      if (!daycare.facilityType || !filters.facilityTypes.includes(daycare.facilityType)) return false;
    }
    return true;
  }), [daycares, searchQuery, filters.facilityTypes]);

  // Toggle daycare comparison (max 3)
  const toggleCompare = (daycare: Daycare) => {
    setComparedDaycares((prev) => {
      const isAlreadyCompared = prev.some((d) => d.id === daycare.id);
      if (isAlreadyCompared) {
        return prev.filter((d) => d.id !== daycare.id);
      }
      if (prev.length >= 3) {
        return prev; // Don't add more than 3
      }
      return [...prev, daycare];
    });
  };

  // Get daycares to show on map (only compared ones if any are selected)
  const mapDaycares = comparedDaycares.length > 0 ? comparedDaycares : filteredDaycares;

  // Employer Benefits shows non-onsite companies; On-Site Daycare shows onsite-only — exclusive subsets
  const employerCompaniesToShow = useMemo(() => [
    ...(showEmployerBenefitsPins ? employerBenefits.filter(c => !c.benefits.onSiteDaycare) : []),
    ...(showOnSiteDaycarePins ? employerBenefits.filter(c => c.benefits.onSiteDaycare) : []),
  ], [showEmployerBenefitsPins, showOnSiteDaycarePins, employerBenefits]);

  const backToLanding = () => {
    restoredScrollY.current = landingScrollY.current;
    isPoppingRef.current = true;
    setCurrentView("landing");
  };

  // Show landing page
  if (currentView === "landing") {
    return (
      <LandingPage
        onGetStarted={() => { landingScrollY.current = currentScrollY.current; setCurrentView("needs-form"); }}
        onAbout={() => { landingScrollY.current = currentScrollY.current; setCurrentView("about"); }}
        onEmployerBenefits={() => {
          landingScrollY.current = currentScrollY.current;
          setSelectedEmployerName(null);
          setEmployerBenefitsPreviousView("landing");
          setCurrentView("employer-benefits");
        }}
        onTrust={() => setCurrentView("news")}
        onConcierge={() => { landingScrollY.current = currentScrollY.current; setConciergePreviousView("landing"); setCurrentView("concierge"); }}
      />
    );
  }

  // Show news search page
  if (currentView === "news") {
    return <NewsPage onBack={() => setCurrentView("landing")} />;
  }

  // Show employer benefits page
  if (currentView === "employer-benefits") {
    const ebLat = ebLocation?.lat ?? userLocation.lat;
    const ebLng = ebLocation?.lng ?? userLocation.lng;
    const ebLabel = ebLocation?.label ?? locationLabel;

    const geocodeEbLocation = async () => {
      if (!ebLocationInput.trim()) return;
      setEbLocationLoading(true);
      setEbLocationError(null);
      try {
        const res = await fetch(`${API_URL}/api/geocode?address=${encodeURIComponent(ebLocationInput)}`);
        if (!res.ok) throw new Error("Location not found");
        const data = await res.json();
        if (!data.lat || !data.lng) throw new Error("Location not found");
        setEbLocation({ lat: data.lat, lng: data.lng, label: data.label ?? ebLocationInput });
        setEbLocationError(null);
      } catch {
        setEbLocationError("Couldn't find that location. Try a city, zip code, or address in CA or MN.");
      } finally {
        setEbLocationLoading(false);
      }
    };

    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        {/* Header */}
        <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
          <div className="px-6 py-4 flex items-center justify-between">
            <button
              onClick={employerBenefitsPreviousView === "search" ? () => setCurrentView("search") : backToLanding}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="size-5" />
              <span className="font-medium">Back</span>
            </button>
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="CareWayr Logo" className="size-6" />
              <span className="font-bold text-xl text-gray-900">CareWayr</span>
            </div>
            <div className="w-20" />
          </div>
        </header>

        {/* Hero */}
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 text-white py-12">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <div className="w-16 h-16 mx-auto mb-4">
              <img src="/workplace-benefits.png" alt="" aria-hidden="true" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-3xl font-bold mb-3">Employer Childcare Benefits</h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Discover companies near you that offer childcare benefits like on-site daycare,
              backup care, and childcare subsidies.
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">

          {/* Disclaimer */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
            <MapPin className="size-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800 text-sm">Results are location-specific</p>
              <p className="text-amber-700 text-sm mt-0.5">
                This database only shows employers within <strong>50 miles</strong> of your selected location. Companies outside that radius won't appear — use the location search below to check a different area.
              </p>
            </div>
          </div>

          {/* Location search */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <MapPin className="size-4 text-teal-600" />
              {(ebLocation || careNeeds)
                ? <>Currently showing results near <span className="text-teal-700 font-semibold">{ebLabel}</span></>
                : "Enter a location below to find employers near you."}
            </p>
            <form
              onSubmit={(e) => { e.preventDefault(); setEbShowSuggestions(false); geocodeEbLocation(); }}
              className="flex gap-2"
            >
              <div ref={ebContainerRef} className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search a different location (city, zip, or address)..."
                  value={ebLocationInput}
                  onChange={(e) => { setEbLocationInput(e.target.value); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); setEbShowSuggestions(false); geocodeEbLocation(); }
                    if (e.key === "Escape") setEbShowSuggestions(false);
                  }}
                  onFocus={() => { if (ebSuggestions.length > 0) setEbShowSuggestions(true); }}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
                {ebShowSuggestions && ebSuggestions.length > 0 && (
                  <ul className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                    {ebSuggestions.map((s, i) => (
                      <li key={i}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setEbLocationInput(s.label);
                            setEbLocation({ lat: s.lat, lng: s.lng, label: s.label });
                            setEbShowSuggestions(false);
                            setEbSuggestions([]);
                          }}
                          className="w-full text-left px-4 py-3 text-sm text-gray-800 hover:bg-teal-50 flex items-start gap-2 border-b border-gray-100 last:border-0"
                        >
                          <MapPin className="size-4 text-teal-500 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="line-clamp-2">{s.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button
                type="submit"
                disabled={ebLocationLoading || !ebLocationInput.trim()}
                className="px-4 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {ebLocationLoading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                Search
              </button>
            </form>
            {ebLocationError && <p className="text-sm text-red-600">{ebLocationError}</p>}
          </div>

          {(ebLocation || careNeeds) ? (
            <EmployerBenefits
              lat={ebLat}
              lng={ebLng}
              radius={50}
              initialSearch={selectedEmployerName ?? undefined}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
              <Building2 className="size-12 text-gray-300 mb-4" />
              <p className="text-gray-500 text-sm">Enter your location above to find employers with childcare benefits near you.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Show about page
  if (currentView === "about") {
    return <AboutPage onBack={backToLanding} />;
  }

  // Show concierge page
  if (currentView === "concierge") {
    return (
      <ConciergePage
        onBack={conciergePreviousView === "search" ? () => setCurrentView("search") : backToLanding}
        onGetStarted={() => {
          // Future feature: consultation scheduling
          alert("Consultation scheduling coming soon! Please contact us directly.");
        }}
      />
    );
  }

  // Show needs form
  if (currentView === "needs-form") {
    return (
      <NeedsForm
        initialValues={careNeeds ?? undefined}
        onSubmit={(needs) => {
          setCareNeeds(needs);
          setSelectedDaycare(null);
          setPinnedDaycare(null);
          setCommutePolyline(null);
          setInspectionDisclaimerDismissed(false);
          // Pre-populate facility type filter from selected care types — only for
          // states with a curated type taxonomy. Elsewhere, leave the filter empty
          // so results are never silently narrowed to zero (graceful degradation).
          const submittedState = needs.locations?.[0]?.state ?? "CA";
          const mapped = new Set<string>();
          if (TYPED_STATES.has(submittedState)) {
            for (const ct of needs.careTypes) {
              for (const ft of CARE_TYPE_TO_FACILITY_TYPES[ct] ?? []) {
                mapped.add(ft);
              }
            }
          }
          setFilters((prev) => ({ ...prev, facilityTypes: [...mapped] }));
          setCurrentView("search");
        }}
        onBack={() => {
          restoredScrollY.current = landingScrollY.current;
          isPoppingRef.current = true;
          setCurrentView("landing");
        }}
      />
    );
  }

  const activeFilterCount = (!isCommuteMode && filters.maxDistance < 15 ? 1 : 0) + filters.facilityTypes.length;

  return (
    <ErrorBoundary>
    <div className="h-screen-ios flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm shrink-0 pt-safe">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCurrentView("landing")}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <img
                src="/logo.png"
                alt="CareWayr Logo"
                className="h-10 w-auto rounded-lg"
              />
              <span className="text-xl font-semibold"><span className="text-teal-600">Care</span><span className="text-orange-500">Wayr</span></span>
            </button>
            <button
              onClick={() => setCurrentView("needs-form")}
              className="flex items-center gap-2 text-[rgb(84,187,186)] hover:text-teal-700 transition-colors"
            >
              <ArrowLeft className="size-4" />
              Edit Preferences
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <div className="md:hidden flex shrink-0 border-b border-gray-200 bg-white">
        <button
          onClick={() => {
            setMobileView("list");
            setSelectedDaycare(null);
            setPinnedDaycare(null);
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${
            mobileView === "list"
              ? "bg-teal-600 text-white"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          <Search className="size-4" />
          List
        </button>
        <button
          onClick={() => {
            setMobileView("map");
            setSelectedDaycare(null);
            setPinnedDaycare(null);
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${
            mobileView === "map"
              ? "bg-teal-600 text-white"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          <MapPin className="size-4" />
          Map
        </button>
      </div>

      {/* Main Content - 50/50 Split Screen */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Filters Modal - Slides in from left */}
        {showFilters && (
          <>
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/20 z-40"
              onClick={() => setShowFilters(false)}
            />
            {/* Filters Panel */}
            <div className="absolute left-0 top-0 bottom-0 w-80 bg-white shadow-2xl z-50 flex flex-col">
              {/* Filters Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between shrink-0">
                <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
                <button
                  onClick={() => setShowFilters(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="size-5 text-gray-500" />
                </button>
              </div>

              {/* Filters Content */}
              <div className="flex-1 overflow-y-auto p-4">
                {/* Distance Filter — hidden in commute mode */}
                <div className={`mb-6 ${isCommuteMode ? "hidden" : ""}`}>
                  <label className="block text-sm font-medium text-gray-900 mb-3">
                    Maximum Distance
                  </label>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-teal-600 mb-2">
                      {filters.maxDistance} miles
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={filters.maxDistance}
                      onChange={(e) => setFilters({ ...filters, maxDistance: parseInt(e.target.value) })}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-2">
                      <span>1 mi</span>
                      <span>50 mi</span>
                    </div>
                  </div>
                </div>

                {/* Facility Type Filter — only shown for states with curated types */}
                {TYPED_STATES.has(locationState) && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-900 mb-3">
                    Facility Type
                  </label>
                  <div className="space-y-2">
                    {(locationState === "MN" ? MN_FACILITY_TYPES : locationState === "WA" ? WA_FACILITY_TYPES : CA_FACILITY_TYPES).map((type) => (
                      <button
                        key={type.id}
                        onClick={() => {
                          setFilters({
                            ...filters,
                            facilityTypes: filters.facilityTypes.includes(type.id)
                              ? filters.facilityTypes.filter(t => t !== type.id)
                              : [...filters.facilityTypes, type.id]
                          });
                        }}
                        className={`w-full px-4 py-3 rounded-xl text-left font-medium transition-colors ${
                          filters.facilityTypes.includes(type.id)
                            ? type.color === "pink" ? "bg-pink-600 text-white"
                            : type.color === "purple" ? "bg-purple-600 text-white"
                            : type.color === "blue" ? "bg-blue-600 text-white"
                            : "bg-teal-600 text-white"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>
                )}

              </div>

              {/* Filters Footer */}
              <div className="p-4 border-t border-gray-200 shrink-0 space-y-2">
                <button
                  onClick={() => setFilters({ maxDistance: 15, facilityTypes: [] })}
                  className="w-full py-3 text-gray-600 hover:text-gray-900 font-medium transition-colors"
                >
                  Reset Filters
                </button>
                <button
                  onClick={() => setShowFilters(false)}
                  className="w-full py-3 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700 transition-colors"
                >
                  Show {filteredDaycares.length} Results
                </button>
              </div>
            </div>
          </>
        )}

        {/* Left Half - Results */}
        <div className={`${mobileView === "map" ? "hidden md:flex" : "flex"} w-full md:w-1/2 flex-col border-r border-gray-200 bg-white`}>
          {/* Search Bar & Filter Button */}
          <div className="p-4 border-b border-gray-100 shrink-0">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
              </div>
              <button
                onClick={() => setShowFilters(true)}
                className={`px-4 py-3 rounded-xl border transition-colors flex items-center gap-2 ${
                  activeFilterCount > 0
                    ? "bg-teal-50 border-teal-200 text-teal-700"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                }`}
              >
                <SlidersHorizontal className="size-5" />
                {activeFilterCount > 0 && (
                  <span className="bg-teal-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between mt-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-900">{filteredDaycares.length}</span> daycare centers
              </p>
              <p className="text-xs text-gray-500">
                Near {locationLabel}
              </p>
            </div>
          </div>

          {/* Inspection data disclaimer for non-CA states */}
          {primaryLocation?.state && primaryLocation.state !== 'CA' && !inspectionDisclaimerDismissed && (
            <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 shrink-0 flex items-start gap-3">
              <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-sm text-amber-800 flex-1">
                Inspection and complaint report data is currently only available for California centers. This information isn't shown for centers in other states yet.
              </p>
              <button
                type="button"
                onClick={() => setInspectionDisclaimerDismissed(true)}
                className="p-0.5 text-amber-600 hover:text-amber-800 transition-colors shrink-0"
                aria-label="Dismiss"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          {/* Comparison Mode Bar */}
          {comparedDaycares.length > 0 && (
            <div className="px-4 py-3 bg-teal-50 border-b border-teal-100 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="bg-teal-600 text-white text-sm font-medium px-2 py-1 rounded-full">
                    {comparedDaycares.length}/3
                  </span>
                  <span className="text-sm text-teal-800 font-medium">
                    {comparedDaycares.length === 1 ? "1 daycare" : `${comparedDaycares.length} daycares`} selected
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {comparedDaycares.length >= 2 && (
                    <button
                      onClick={() => setShowCompare(true)}
                      className="text-sm bg-teal-600 text-white font-medium px-3 py-1.5 rounded-lg hover:bg-teal-700 transition-colors"
                    >
                      Compare
                    </button>
                  )}
                  <button
                    onClick={() => setComparedDaycares([])}
                    className="text-sm text-teal-600 hover:text-teal-800 font-medium flex items-center gap-1"
                  >
                    <X className="size-4" />
                    Clear
                  </button>
                </div>
              </div>
              <p className="text-xs text-teal-600 mt-1">
                {comparedDaycares.length < 2
                  ? "Select one more to compare"
                  : "Only selected daycares are shown on the map"}
              </p>
            </div>
          )}

          {/* Results List */}
          <div className="flex-1 overflow-y-auto p-4 pb-safe space-y-3">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="size-8 text-teal-600 animate-spin mb-4" />
                <p className="text-gray-600">Loading daycares...</p>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <MapPin className="size-12 text-red-300 mx-auto mb-4" />
                <p className="text-red-600 font-medium">Error loading daycares</p>
                <p className="text-gray-500 text-sm mt-1">{error}</p>
                <p className="text-gray-400 text-xs mt-2">Make sure the API server is running (npm run server)</p>
              </div>
            ) : filteredDaycares.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="size-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No daycare centers found</p>
                <p className="text-gray-500 text-sm mt-1">Try adjusting your filters or search</p>
              </div>
            ) : (
              filteredDaycares.map(daycare => (
                <div key={daycare.id} id={`daycare-${daycare.id}`} onMouseEnter={() => prefetchDaycareHours(daycare.id, daycare.stateCode)}>
                  <DaycareCard
                    daycare={daycare}
                    isSelected={selectedDaycare?.id === daycare.id}
                    isPinned={pinnedDaycare?.id === daycare.id}
                    isCompared={comparedDaycares.some((d) => d.id === daycare.id)}
                    canCompare={comparedDaycares.length < 3 || comparedDaycares.some((d) => d.id === daycare.id)}
                    onClick={() => {
                      mobileReturnTab.current = "list";
                      setPinnedDaycare(daycare);
                      setSelectedDaycare(daycare);
                    }}
                    onPinClick={() => {
                      // Toggle pin - if already pinned, unpin it
                      if (pinnedDaycare?.id === daycare.id) {
                        setPinnedDaycare(null);
                      } else {
                        setPinnedDaycare(daycare);
                      }
                      setSelectedDaycare(null);
                    }}
                    onCompareToggle={() => toggleCompare(daycare)}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Mobile Map Panel */}
        {mobileView === "map" && (
          <div className="md:hidden flex-1 relative">
            <DaycareMap
              daycares={showDaycarePins ? mapDaycares : []}
              workplaces={showWorkplacePins ? workplaces : []}
              employerCompanies={employerCompaniesToShow}
              userLocation={userLocation}
              userLocations={userLocations}
              selectedDaycare={selectedDaycare}
              pinnedDaycare={pinnedDaycare}
              routePolyline={routePolyline}
              commutePolyline={commutePolyline}
              isCommuteMode={isCommuteMode}
              onDaycareClick={(daycare) => {
                mobileReturnTab.current = "map";
                setPinnedDaycare(daycare);
              }}
              onMapClick={() => {
                setPinnedDaycare(null);
                setSelectedDaycare(null);
              }}
              onEmployerBenefitsClick={(company) => {
                setSelectedEmployerName(company.name);
                setEmployerBenefitsPreviousView("search");
                setCurrentView("employer-benefits");
              }}
              radiusMiles={filters.maxDistance}
              disablePopups={true}
              disablePinZoom={true}
            />
            {/* Map Pin Toggle Controls */}
            <div className="absolute top-0 inset-x-0 bg-white border-b border-gray-200 shadow-sm px-3 py-2 z-[1000] flex gap-2">
              <MapToggleButton active={showDaycarePins} activeClass="bg-purple-100 text-purple-700" icon={<img src="/updated-baby.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Childcare Centers" title="Toggle daycare pins" onClick={() => setShowDaycarePins(!showDaycarePins)} />
              <MapToggleButton active={showWorkplacePins} activeClass="bg-gray-200 text-gray-600" icon={<img src="/businesses.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Workplaces" title="Toggle workplace pins" onClick={() => setShowWorkplacePins(!showWorkplacePins)} />
              <MapToggleButton active={showEmployerBenefitsPins} activeClass="bg-teal-100 text-teal-700" icon={<img src="/businesses-benefits.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Employer Benefits" title="Toggle employer childcare benefits" onClick={() => setShowEmployerBenefitsPins(!showEmployerBenefitsPins)} />
              <MapToggleButton active={showOnSiteDaycarePins} activeClass="bg-amber-100 text-amber-700" icon={<Star className="size-4 text-amber-500" aria-hidden="true" />} label="On-Site Daycare" title="Toggle on-site daycare employers" onClick={() => setShowOnSiteDaycarePins(!showOnSiteDaycarePins)} />
            </div>
            {/* Pinned daycare info box */}
            {pinnedDaycare && (
              <div className="absolute bottom-4 left-4 right-4 bg-white rounded-xl shadow-lg p-4 z-[1000]">
                <div className="flex items-start gap-3">
                  <div className="bg-teal-100 p-2 rounded-lg shrink-0">
                    <MapPin className="size-5 text-teal-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{pinnedDaycare.name}</h3>
                    <p className="text-sm text-gray-500 truncate">{pinnedDaycare.address}</p>
                    <p className="text-sm text-teal-600 font-medium mt-1">{pinnedDaycare.distance} mi away</p>
                  </div>
                </div>
                {pinnedTravelLoading && (
                  <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                    <Loader2 className="size-3 animate-spin" />
                    <span>Calculating travel time...</span>
                  </div>
                )}
                {!pinnedTravelLoading && pinnedTravel && (
                  <div className="flex gap-4 mt-2 pt-2 border-t border-gray-100">
                    {pinnedTravel.driving && (
                      <div className="flex items-center gap-1.5 text-sm text-gray-700">
                        <Car className="size-4 text-teal-600" />
                        <span className="font-medium">{pinnedTravel.driving}</span>
                      </div>
                    )}
                    {pinnedTravel.walking && (
                      <div className="flex items-center gap-1.5 text-sm text-gray-700">
                        <Footprints className="size-4 text-teal-600" />
                        <span className="font-medium">{pinnedTravel.walking}</span>
                      </div>
                    )}
                  </div>
                )}
                <button
                  onClick={() => {
                    mobileReturnTab.current = "map";
                    setSelectedDaycare(pinnedDaycare);
                  }}
                  className="w-full mt-3 bg-teal-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-teal-700 transition-colors text-sm"
                >
                  View Details
                </button>
              </div>
            )}
          </div>
        )}

        {/* Right Half - Map or Detail View */}
        {/* mobileView === "map" check prevents a second Leaflet instance running
            simultaneously alongside the mobile map — Leaflet registers global DOM
            listeners and two concurrent instances can corrupt each other on cleanup. */}
        <div className="hidden md:flex w-1/2 flex-col">
          {mobileView === "map" ? null : selectedDaycare ? (
            <DaycareDetail
              daycare={selectedDaycare}
              userLocation={userLocation}
              onClose={() => {
                setSelectedDaycare(null);
              }}
              onConcierge={() => { setConciergePreviousView("search"); setCurrentView("concierge"); }}
            />
          ) : (
            <div className="flex-1 relative">
              <DaycareMap
                daycares={showDaycarePins ? mapDaycares : []}
                workplaces={showWorkplacePins ? workplaces : []}
                employerCompanies={employerCompaniesToShow}
                userLocation={userLocation}
                userLocations={userLocations}
                selectedDaycare={selectedDaycare}
                pinnedDaycare={pinnedDaycare}
                routePolyline={routePolyline}
                commutePolyline={commutePolyline}
                isCommuteMode={isCommuteMode}
                onDaycareClick={(daycare) => {
                  setPinnedDaycare(daycare);
                }}
                onMapClick={() => {
                  setPinnedDaycare(null);
                  setSelectedDaycare(null);
                }}
                onEmployerBenefitsClick={(company) => {
                  setSelectedEmployerName(company.name);
                  setEmployerBenefitsPreviousView("search");
                  setCurrentView("employer-benefits");
                }}
                radiusMiles={filters.maxDistance}
              />
              {/* Map Pin Toggle Controls */}
              <div className="absolute top-0 inset-x-0 bg-white border-b border-gray-200 shadow-sm px-3 py-2 z-[1000] flex gap-2">
                <MapToggleButton active={showDaycarePins} activeClass="bg-purple-100 text-purple-700" icon={<img src="/updated-baby.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Childcare Centers" title="Toggle daycare pins" onClick={() => setShowDaycarePins(!showDaycarePins)} />
                <MapToggleButton active={showWorkplacePins} activeClass="bg-gray-200 text-gray-600" icon={<img src="/businesses.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Workplaces" title="Toggle workplace pins" onClick={() => setShowWorkplacePins(!showWorkplacePins)} />
                <MapToggleButton active={showEmployerBenefitsPins} activeClass="bg-teal-100 text-teal-700" icon={<img src="/businesses-benefits.png" alt="" aria-hidden="true" className="size-4 object-contain mix-blend-multiply" />} label="Employer Benefits" title="Toggle employer childcare benefits" onClick={() => setShowEmployerBenefitsPins(!showEmployerBenefitsPins)} />
                <MapToggleButton active={showOnSiteDaycarePins} activeClass="bg-amber-100 text-amber-700" icon={<Star className="size-4 text-amber-500" aria-hidden="true" />} label="On-Site Daycare" title="Toggle on-site daycare employers" onClick={() => setShowOnSiteDaycarePins(!showOnSiteDaycarePins)} />
              </div>
              {/* Pinned daycare info box */}
              {pinnedDaycare && (
                <div className="absolute bottom-4 left-4 bg-white rounded-xl shadow-lg p-4 max-w-xs z-[1000]">
                  <div className="flex items-start gap-3">
                    <div className="bg-teal-100 p-2 rounded-lg shrink-0">
                      <MapPin className="size-5 text-teal-600" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{pinnedDaycare.name}</h3>
                      <p className="text-sm text-gray-500 truncate">{pinnedDaycare.address}</p>
                      <p className="text-sm text-teal-600 font-medium mt-1">{pinnedDaycare.distance} mi away</p>
                    </div>
                  </div>
                  {pinnedTravelLoading && (
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                      <Loader2 className="size-3 animate-spin" />
                      <span>Calculating travel time...</span>
                    </div>
                  )}
                  {!pinnedTravelLoading && pinnedTravel && (
                    <div className="flex gap-4 mt-2 pt-2 border-t border-gray-100">
                      {pinnedTravel.driving && (
                        <div className="flex items-center gap-1.5 text-sm text-gray-700">
                          <Car className="size-4 text-teal-600" />
                          <span className="font-medium">{pinnedTravel.driving}</span>
                        </div>
                      )}
                      {pinnedTravel.walking && (
                        <div className="flex items-center gap-1.5 text-sm text-gray-700">
                          <Footprints className="size-4 text-teal-600" />
                          <span className="font-medium">{pinnedTravel.walking}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    onClick={() => setSelectedDaycare(pinnedDaycare)}
                    className="w-full mt-3 bg-teal-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-teal-700 transition-colors text-sm"
                  >
                    View Details
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Detail Modal — z-[1500] sits above Leaflet marker pane (z-600),
          the map toggle bar (z-1000), and the Leaflet popup pane (z-1100). */}
      {selectedDaycare && (
        <div className="md:hidden fixed inset-0 z-[1500] flex flex-col bg-white">
          <DaycareDetail
            daycare={selectedDaycare}
            userLocation={userLocation}
            onClose={() => {
              setSelectedDaycare(null);
              setMobileView(mobileReturnTab.current);
            }}
            onConcierge={() => { setConciergePreviousView("search"); setCurrentView("concierge"); }}
          />
        </div>
      )}

      {/* Compare Modal */}
      {showCompare && comparedDaycares.length >= 2 && (
        <DaycareCompare
          daycares={comparedDaycares}
          onClose={() => setShowCompare(false)}
          onViewDetail={(daycare) => {
            setSelectedDaycare(daycare);
            setPinnedDaycare(daycare);
          }}
        />
      )}
    </div>
    </ErrorBoundary>
  );
}
