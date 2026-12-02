import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Baby,
  Building2,
  Clock,
  CalendarDays,
  MapPin,
  Navigation,
  Loader2,
  CheckCircle2,
  Search,
  ShieldCheck,
  Route,
  Home,
  Briefcase,
  LucideIcon,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

export interface Child {
  id: string;
  age: string;
}

export interface DaySchedule {
  dayId: string;
  startTime: string;
  endTime: string;
}

export interface CareNeeds {
  children: Child[];
  careTypes: string[];
  daysNeeded: string[];
  daySchedules: DaySchedule[];
  startTime: string;
  endTime: string;
  startDate: string;
  locations: Array<{ lat: number; lng: number; label: string; state?: string; name: string }>;
}

interface LocationEntry {
  id: string;
  name: string;
  input: string;
  resolved: { lat: number; lng: number; label: string; state?: string } | null;
  loading: boolean;
  error: string | null;
}

interface NeedsFormProps {
  onSubmit: (needs: CareNeeds) => void;
  onBack: () => void;
  initialValues?: CareNeeds;
}

interface CareTypeOption {
  id: string;
  label: string;
  description: string;
  imageSrc: string;
  comingSoon?: boolean;
}

interface DayOption {
  id: string;
  label: string;
  fullLabel: string;
}

interface StartDateOption {
  id: string;
  label: string;
}

// =============================================================================
// Constants
// =============================================================================

const CARE_TYPE_OPTIONS: CareTypeOption[] = [
  {
    id: "daycare",
    label: "Day Care Center",
    description: "Full-day care for infants and toddlers",
    imageSrc: "/updated-baby.png",
  },
  {
    id: "preschool",
    label: "Preschool/Infant Center",
    description: "Early education for ages 3-5",
    imageSrc: "/preschool.png",
  },
  {
    id: "school-age",
    label: "School Age Center",
    description: "Programs for school-aged children",
    imageSrc: "/open-book.png",
  },
  {
    id: "childcare-center",
    label: "Childcare Center",
    description: "Licensed center-based childcare",
    imageSrc: "/three-blocks.png",
  },
  {
    id: "after-school",
    label: "After-School Care",
    description: "Care after school hours",
    imageSrc: "/after-school.png",
    comingSoon: true,
  },
  {
    id: "before-school",
    label: "Before-School Care",
    description: "Early morning care before school",
    imageSrc: "/morning.png",
    comingSoon: true,
  },
  {
    id: "overnight-care",
    label: "Overnight Care",
    description: "Late night programs",
    imageSrc: "/night.png",
    comingSoon: true,
  },
  {
    id: "drop-in",
    label: "Drop-In Care",
    description: "Flexible, as-needed care",
    imageSrc: "/drop-in.png",
    comingSoon: true,
  },
];

const DAYS_OF_WEEK: DayOption[] = [
  { id: "monday", label: "Mon", fullLabel: "Monday" },
  { id: "tuesday", label: "Tue", fullLabel: "Tuesday" },
  { id: "wednesday", label: "Wed", fullLabel: "Wednesday" },
  { id: "thursday", label: "Thu", fullLabel: "Thursday" },
  { id: "friday", label: "Fri", fullLabel: "Friday" },
  { id: "saturday", label: "Sat", fullLabel: "Saturday" },
  { id: "sunday", label: "Sun", fullLabel: "Sunday" },
];

const START_DATE_OPTIONS: StartDateOption[] = [
  { id: "immediately", label: "Immediately" },
  { id: "2-weeks", label: "Within 2 weeks" },
  { id: "1-month", label: "Within 1 month" },
  { id: "2-months", label: "Within 2 months" },
  { id: "3-months", label: "Within 3 months" },
  { id: "flexible", label: "Flexible / Just browsing" },
];

const AGE_OPTIONS = [
  "0-6 months",
  "6-12 months",
  "1 year",
  "2 years",
  "3 years",
  "4 years",
  "5 years",
  "6+ years",
];

const DEFAULT_SCHEDULE = { startTime: "08:00", endTime: "18:00" };

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

// =============================================================================
// Sub-Components
// =============================================================================

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.png" alt="" className="h-10 w-auto rounded-lg" aria-hidden="true" />
      <span className="text-xl font-semibold">
        <span className="text-teal-600">Care</span>
        <span className="text-orange-500">Wayr</span>
      </span>
    </div>
  );
}

interface ChildRowProps {
  child: Child;
  index: number;
  canRemove: boolean;
  onAgeChange: (id: string, age: string) => void;
  onRemove: (id: string) => void;
}

function ChildRow({ child, index, canRemove, onAgeChange, onRemove }: ChildRowProps) {
  return (
    <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
      <span className="text-sm font-medium text-gray-500 w-20">Child {index + 1}</span>
      <select
        value={child.age}
        onChange={(e) => onAgeChange(child.id, e.target.value)}
        className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
        aria-label={`Age for child ${index + 1}`}
      >
        <option value="">Select age</option>
        {AGE_OPTIONS.map((age) => (
          <option key={age} value={age}>
            {age}
          </option>
        ))}
      </select>
      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(child.id)}
          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
          aria-label={`Remove child ${index + 1}`}
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

interface CareTypeCardProps {
  option: CareTypeOption;
  isSelected: boolean;
  onToggle: () => void;
}

function CareTypeCard({ option, isSelected, onToggle }: CareTypeCardProps) {
  if (option.comingSoon) {
    return (
      <div className="p-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed">
        <div className="flex items-center gap-2">
          <img src={option.imageSrc} alt="" className="size-6 object-contain grayscale" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-gray-400">{option.label}</p>
            <p className="text-xs text-gray-400">Coming soon</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`p-4 rounded-xl border-2 text-left transition-all ${
        isSelected
          ? "border-teal-600 bg-teal-50"
          : "border-gray-200 hover:border-gray-300 bg-white"
      }`}
      aria-pressed={isSelected}
    >
      <div className="flex items-start gap-3">
        <img src={option.imageSrc} alt="" className="size-9 object-contain mix-blend-multiply" aria-hidden="true" />
        <div>
          <p className={`font-medium ${isSelected ? "text-teal-900" : "text-gray-900"}`}>
            {option.label}
          </p>
          <p className="text-sm text-gray-500">{option.description}</p>
        </div>
      </div>
    </button>
  );
}

interface DayButtonProps {
  day: DayOption;
  isSelected: boolean;
  onToggle: () => void;
}

function DayButton({ day, isSelected, onToggle }: DayButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-6 py-3 rounded-xl font-medium transition-all ${
        isSelected
          ? "bg-teal-600 text-white"
          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      }`}
      aria-pressed={isSelected}
    >
      {day.label}
    </button>
  );
}

interface DayScheduleRowProps {
  day: DayOption;
  schedule: DaySchedule;
  onUpdate: (field: "startTime" | "endTime", value: string) => void;
}

function DayScheduleRow({ day, schedule, onUpdate }: DayScheduleRowProps) {
  const isInvalidRange = schedule.endTime <= schedule.startTime;
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="p-4 bg-teal-50 rounded-xl border border-teal-100"
    >
      <div className="flex items-center gap-2 mb-3">
        <Clock className="size-4 text-teal-600" aria-hidden="true" />
        <span className="font-medium text-teal-900">{day.fullLabel}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Drop-off</label>
          <input
            type="time"
            value={schedule.startTime}
            onChange={(e) => onUpdate("startTime", e.target.value)}
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pick-up</label>
          <input
            type="time"
            value={schedule.endTime}
            onChange={(e) => onUpdate("endTime", e.target.value)}
            aria-invalid={isInvalidRange}
            className={`w-full px-3 py-2 bg-white border rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:border-transparent ${
              isInvalidRange
                ? "border-red-400 focus:ring-red-500"
                : "border-gray-200 focus:ring-teal-500"
            }`}
          />
        </div>
      </div>
      {isInvalidRange && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          Pick-up time must be after drop-off time
        </p>
      )}
    </motion.div>
  );
}

interface StartDateButtonProps {
  option: StartDateOption;
  isSelected: boolean;
  onSelect: () => void;
}

function StartDateButton({ option, isSelected, onSelect }: StartDateButtonProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`px-4 py-3 rounded-xl font-medium transition-all ${
        isSelected
          ? "bg-teal-600 text-white"
          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      }`}
      aria-pressed={isSelected}
    >
      {option.label}
    </button>
  );
}

interface FormSectionProps {
  icon: LucideIcon;
  imgSrc?: string;
  title: string;
  children: React.ReactNode;
  delay?: number;
  headerRight?: React.ReactNode;
}

function FormSection({ icon: Icon, imgSrc, title, children, delay = 0, headerRight }: FormSectionProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          {imgSrc ? (
            <img src={imgSrc} alt="" aria-hidden="true" className="size-9 object-contain mix-blend-multiply" />
          ) : (
            <Icon className="size-5 text-teal-600" aria-hidden="true" />
          )}
          {title}
        </h2>
        {headerRight}
      </div>
      {children}
    </motion.section>
  );
}

interface Suggestion {
  label: string;
  lat: number;
  lng: number;
  state: string;
}

interface LocationRowProps {
  entry: LocationEntry;
  showName: boolean;
  canRemove: boolean;
  onInputChange: (id: string, input: string) => void;
  onSearch: (id: string, address: string) => void;
  onSuggestionSelect: (id: string, suggestion: Suggestion) => void;
  onUseCurrentLocation: (id: string) => void;
  onRemove: (id: string) => void;
}

function LocationRow({
  entry,
  showName,
  canRemove,
  onInputChange,
  onSearch,
  onSuggestionSelect,
  onUseCurrentLocation,
  onRemove,
}: LocationRowProps) {
  const LocationIcon = entry.name === "Work" ? Briefcase : Home;
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced suggestion fetch
  const fetchSuggestions = useCallback((value: string) => {
    if (value.trim().length < 2) { setSuggestions([]); return; }
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    fetch(`${API_URL}/api/geocode/suggest?q=${encodeURIComponent(value)}`, { signal: abortRef.current.signal })
      .then(r => r.ok ? r.json() : [])
      .then(data => { setSuggestions(data); setShowSuggestions(data.length > 0); })
      .catch((err) => { if (err.name !== 'AbortError') setSuggestions([]); });
  }, []);

  useEffect(() => {
    if (entry.resolved) {
      if (abortRef.current) abortRef.current.abort();
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(() => fetchSuggestions(entry.input), 500);
    return () => clearTimeout(timer);
  }, [entry.input, entry.resolved, fetchSuggestions]);

  return (
    <div className="space-y-3">
      {showName && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <LocationIcon className="size-4 text-teal-600" aria-hidden="true" />
            {entry.name}
          </div>
          {canRemove && (
            <button
              type="button"
              onClick={() => onRemove(entry.id)}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors"
              aria-label={`Remove ${entry.name} location`}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      )}
      <div ref={containerRef} className="relative flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={entry.input}
            onChange={(e) => {
              onInputChange(entry.id, e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (abortRef.current) abortRef.current.abort();
                setShowSuggestions(false);
                if (entry.input.trim()) onSearch(entry.id, entry.input.trim());
              }
              if (e.key === "Escape") setShowSuggestions(false);
            }}
            onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
            placeholder="e.g. Austin, TX · 60601 · Seattle, WA"
            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
              {suggestions.map((s, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault(); // keep focus on input until selection
                      onInputChange(entry.id, s.label);
                      onSuggestionSelect(entry.id, s);
                      setShowSuggestions(false);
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
          type="button"
          onClick={() => {
            setShowSuggestions(false);
            if (entry.input.trim()) onSearch(entry.id, entry.input.trim());
          }}
          disabled={entry.loading || !entry.input.trim()}
          className="px-5 py-3 bg-teal-600 text-white rounded-xl font-medium hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2 shrink-0"
        >
          {entry.loading ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <Search className="size-5" />
          )}
          Search
        </button>
      </div>
      <button
        type="button"
        onClick={() => onUseCurrentLocation(entry.id)}
        disabled={entry.loading}
        className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium transition-colors disabled:text-gray-400"
      >
        <Navigation className="size-4" />
        Use my current location
      </button>
      {entry.resolved && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
          <CheckCircle2 className="size-5 text-green-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-green-800">Location set</p>
            <p className="text-sm text-green-700">{entry.resolved.label}</p>
          </div>
        </div>
      )}
      {entry.error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-sm text-red-700">{entry.error}</p>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function NeedsForm({ onSubmit, onBack, initialValues }: NeedsFormProps) {
  const [children, setChildren] = useState<Child[]>(
    initialValues?.children ?? [{ id: "1", age: "" }]
  );
  const [careTypes, setCareTypes] = useState<string[]>(initialValues?.careTypes ?? []);
  const [daySchedules, setDaySchedules] = useState<DaySchedule[]>(initialValues?.daySchedules ?? []);
  const [startDate, setStartDate] = useState(initialValues?.startDate ?? "");

  // Location state — supports multiple named locations
  const [locations, setLocations] = useState<LocationEntry[]>(
    initialValues?.locations?.length
      ? initialValues.locations.map((loc, i) => ({
          id: String(i + 1),
          name: loc.name,
          input: loc.label,
          resolved: { lat: loc.lat, lng: loc.lng, label: loc.label, state: loc.state },
          loading: false,
          error: null,
        }))
      : [{ id: "1", name: "Home", input: "", resolved: null, loading: false, error: null }]
  );

  const updateLocation = (id: string, updates: Partial<LocationEntry>) => {
    setLocations((prev) => prev.map((loc) => (loc.id === id ? { ...loc, ...updates } : loc)));
  };

  const addLocation = () => {
    setLocations((prev) => [
      ...prev,
      { id: Date.now().toString(), name: "Work", input: "", resolved: null, loading: false, error: null },
    ]);
  };

  const removeLocation = (id: string) => {
    setLocations((prev) => prev.filter((loc) => loc.id !== id));
  };

  const addChild = () => {
    setChildren([...children, { id: Date.now().toString(), age: "" }]);
  };

  const removeChild = (id: string) => {
    if (children.length > 1) {
      setChildren(children.filter((c) => c.id !== id));
    }
  };

  const updateChildAge = (id: string, age: string) => {
    setChildren(children.map((c) => (c.id === id ? { ...c, age } : c)));
  };

  const toggleCareType = (typeId: string) => {
    setCareTypes((prev) =>
      prev.includes(typeId) ? prev.filter((t) => t !== typeId) : [...prev, typeId]
    );
  };

  const toggleDay = (dayId: string) => {
    const exists = daySchedules.find((s) => s.dayId === dayId);
    if (exists) {
      setDaySchedules(daySchedules.filter((s) => s.dayId !== dayId));
    } else {
      setDaySchedules([...daySchedules, { dayId, ...DEFAULT_SCHEDULE }]);
    }
  };

  const updateDaySchedule = (dayId: string, field: "startTime" | "endTime", value: string) => {
    setDaySchedules(
      daySchedules.map((s) => (s.dayId === dayId ? { ...s, [field]: value } : s))
    );
  };

  const isDaySelected = (dayId: string) => daySchedules.some((s) => s.dayId === dayId);
  const getDaySchedule = (dayId: string) => daySchedules.find((s) => s.dayId === dayId);

  const geocodeEntry = async (id: string, address: string) => {
    updateLocation(id, { loading: true, error: null });
    try {
      const response = await fetch(`${API_URL}/api/geocode?address=${encodeURIComponent(address)}`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Location not found");
      }
      const data = await response.json();
      updateLocation(id, {
        resolved: { lat: data.lat, lng: data.lng, label: data.formattedAddress, state: data.state },
        loading: false,
      });
    } catch (err) {
      updateLocation(id, {
        error: err instanceof Error ? err.message : "Failed to find location",
        resolved: null,
        loading: false,
      });
    }
  };

  const useCurrentLocationFor = (id: string) => {
    if (!navigator.geolocation) {
      updateLocation(id, { error: "Geolocation is not supported by your browser" });
      return;
    }
    updateLocation(id, { loading: true, error: null });
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(`${API_URL}/api/geocode?address=${latitude},${longitude}`);
          if (res.ok) {
            const data = await res.json();
            updateLocation(id, {
              resolved: { lat: data.lat, lng: data.lng, label: data.formattedAddress, state: data.state },
              input: data.formattedAddress,
              loading: false,
            });
          } else {
            const data = await res.json().catch(() => ({}));
            updateLocation(id, {
              error: data.error || "We couldn't verify that location. Please enter a city, ZIP code, or address in the United States.",
              resolved: null,
              loading: false,
            });
          }
        } catch {
          updateLocation(id, {
            error: "Unable to verify your location. Please enter a U.S. city, ZIP code, or address.",
            resolved: null,
            loading: false,
          });
        }
      },
      (err) => {
        updateLocation(id, {
          loading: false,
          error:
            err.code === 1
              ? "Location access denied. Please enter your address manually."
              : "Unable to get your location. Please enter your address manually.",
        });
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      children,
      careTypes,
      daysNeeded: daySchedules.map((s) => s.dayId),
      daySchedules,
      startTime: daySchedules[0]?.startTime || DEFAULT_SCHEDULE.startTime,
      endTime: daySchedules[0]?.endTime || DEFAULT_SCHEDULE.endTime,
      startDate,
      locations: locations
        .filter((loc) => loc.resolved !== null)
        .map((loc) => ({
          lat: loc.resolved!.lat,
          lng: loc.resolved!.lng,
          label: loc.resolved!.label,
          state: loc.resolved!.state,
          name: loc.name,
        })),
    });
  };

  const isFormValid =
    children.every((c) => c.age) &&
    careTypes.length > 0 &&
    daySchedules.length > 0 &&
    daySchedules.every((s) => s.startTime < s.endTime) &&
    locations.some((loc) => loc.resolved !== null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm pt-safe sticky top-0 z-50">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button type="button" onClick={onBack} className="hover:opacity-80 transition-opacity">
              <Logo />
            </button>
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 text-teal-600 hover:text-teal-700 transition-colors"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Tell Us About Your Care Needs
            </h1>
            <p className="text-xl text-gray-600 mb-6">Help us find the perfect match for your family</p>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 border border-teal-100 rounded-full text-sm text-teal-700">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>Your answers are used only to filter results — nothing you enter is saved or stored.</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Location Section */}
            <FormSection
              icon={MapPin}
              imgSrc="/orange-pin.png"
              title="Your Location"
              delay={0.05}
              headerRight={
                <button
                  type="button"
                  onClick={() => {
                    setLocations([{ id: "1", name: "Home", input: "", resolved: null, loading: false, error: null }]);
                    setChildren([{ id: "1", age: "" }]);
                    setCareTypes([]);
                    setDaySchedules([]);
                    setStartDate("");
                  }}
                  className="text-sm text-gray-500 hover:text-gray-700 border border-gray-200 hover:border-gray-300 px-3 py-1 rounded-lg transition-colors bg-white"
                >
                  Clear
                </button>
              }
            >
              <p className="text-gray-600 mb-4">
                {locations.length === 1
                  ? "Enter your home address to find nearby daycares, or add your work address to search along your commute."
                  : "We'll find daycares within \u00bc mile of your driving route between home and work."}
              </p>
              <div className="space-y-6">
                {locations.map((entry, index) => (
                  <div key={entry.id}>
                    {index > 0 && <hr className="border-gray-200 mb-6" />}
                    <LocationRow
                      entry={entry}
                      showName={locations.length > 1}
                      canRemove={entry.name === "Work"}
                      onInputChange={(id, input) => updateLocation(id, { input, resolved: null })}
                      onSearch={geocodeEntry}
                      onSuggestionSelect={(id, s) => updateLocation(id, {
                        input: s.label,
                        resolved: { lat: s.lat, lng: s.lng, label: s.label, state: s.state },
                        error: null,
                      })}
                      onUseCurrentLocation={useCurrentLocationFor}
                      onRemove={removeLocation}
                    />
                  </div>
                ))}
              </div>
              {locations.length === 1 && (
                <button
                  type="button"
                  onClick={addLocation}
                  className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium transition-colors mt-6"
                >
                  <Route className="size-5" aria-hidden="true" />
                  Search along my commute
                </button>
              )}
            </FormSection>

            {/* Children Section */}
            <FormSection
              icon={Baby}
              imgSrc="/updated-baby.png"
              title="Children Needing Care"
              delay={0.1}
            >
              <div className="space-y-4">
                {children.map((child, index) => (
                  <ChildRow
                    key={child.id}
                    child={child}
                    index={index}
                    canRemove={children.length > 1}
                    onAgeChange={updateChildAge}
                    onRemove={removeChild}
                  />
                ))}
                <button
                  type="button"
                  onClick={addChild}
                  className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-medium transition-colors"
                >
                  <Plus className="size-5" aria-hidden="true" />
                  Add Another Child
                </button>
              </div>
            </FormSection>

            {/* Care Type Section */}
            <FormSection
              icon={Building2}
              imgSrc="/businesses.png"
              title="Type of Care Needed"
              delay={0.2}
            >
              <p className="text-gray-600 mb-4">Select all that apply</p>
              <div className="grid sm:grid-cols-2 gap-4">
                {CARE_TYPE_OPTIONS.map((option) => (
                  <CareTypeCard
                    key={option.id}
                    option={option}
                    isSelected={careTypes.includes(option.id)}
                    onToggle={() => toggleCareType(option.id)}
                  />
                ))}
              </div>
            </FormSection>

            {/* Days & Hours Section */}
            <FormSection
              icon={CalendarDays}
              title="Days & Hours Needed"
              delay={0.3}
            >
              <p className="text-gray-600 mb-4">
                Select the days you need care and set the hours for each day
              </p>
              <div className="flex flex-wrap gap-3 mb-6">
                {DAYS_OF_WEEK.map((day) => (
                  <DayButton
                    key={day.id}
                    day={day}
                    isSelected={isDaySelected(day.id)}
                    onToggle={() => toggleDay(day.id)}
                  />
                ))}
              </div>

              <AnimatePresence>
                {daySchedules.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4"
                  >
                    {DAYS_OF_WEEK.filter((day) => isDaySelected(day.id)).map((day) => {
                      const schedule = getDaySchedule(day.id);
                      if (!schedule) return null;
                      return (
                        <DayScheduleRow
                          key={day.id}
                          day={day}
                          schedule={schedule}
                          onUpdate={(field, value) => updateDaySchedule(day.id, field, value)}
                        />
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </FormSection>

            {/* Start Date Section */}
            <FormSection
              icon={CalendarDays}
              title="When Do You Need to Start?"
              delay={0.4}
              headerRight={
                <span className="text-xs font-medium text-gray-400 border border-gray-200 px-2.5 py-1 rounded-lg bg-white">
                  Coming soon
                </span>
              }
            >
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 opacity-40 pointer-events-none select-none">
                {START_DATE_OPTIONS.map((option) => (
                  <StartDateButton
                    key={option.id}
                    option={option}
                    isSelected={startDate === option.id}
                    onSelect={() => setStartDate(option.id)}
                  />
                ))}
              </div>
            </FormSection>

            {/* Submit Button */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="flex justify-center"
            >
              <button
                type="submit"
                disabled={!isFormValid}
                className={`inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-lg transition-all ${
                  isFormValid
                    ? "bg-teal-600 text-white hover:bg-teal-700 hover:shadow-lg hover:shadow-teal-600/25"
                    : "bg-gray-200 text-gray-500 cursor-not-allowed"
                }`}
              >
                Find Matching Daycares
                <ArrowRight className="size-5" aria-hidden="true" />
              </button>
            </motion.div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
