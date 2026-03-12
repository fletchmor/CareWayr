import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, Circle, Polyline, AttributionControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Daycare } from "./daycare-card";

// =============================================================================
// Types
// =============================================================================

export interface Workplace {
  id: string;
  name: string;
  type: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
}

export interface EmployerCompany {
  name: string;
  shortName: string;
  location: { lat: number; lng: number };
  city: string;
  industry: string;
  employees: string;
  benefits: {
    backupCare: boolean;
    childcareSubsidy: boolean;
    flexibleSchedule: boolean;
    onSiteDaycare: boolean;
    dependentCareFSA: boolean;
    parentalLeave: string;
  };
  description: string;
  website: string;
  distance: number;
}

interface DaycareMapProps {
  daycares: Daycare[];
  workplaces?: Workplace[];
  employerCompanies?: EmployerCompany[];
  userLocation: { lat: number; lng: number };
  userLocations?: Array<{ lat: number; lng: number; name: string }>;
  selectedDaycare: Daycare | null;
  pinnedDaycare: Daycare | null;
  routePolyline?: string | null;
  commutePolyline?: string | null;
  isCommuteMode?: boolean;
  onDaycareClick: (daycare: Daycare) => void;
  onMapClick?: () => void;
  radiusMiles: number;
}

// Decode Google Maps encoded polyline string into lat/lng pairs
function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

// =============================================================================
// Constants
// =============================================================================

const MILES_TO_METERS = 1609.34;

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
const TILE_LAYER_URL = `https://api.mapbox.com/styles/v1/canadawarbler/cjci7o0yb8wwi2srv9i42bfrp/tiles/256/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`;
const TILE_LAYER_ATTRIBUTION =
  '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Routing by <a href="https://project-osrm.org/">OSRM</a> | Geocoding by <a href="https://nominatim.org/">Nominatim</a>';

// =============================================================================
// Map Icons
// =============================================================================

// Builds an SVG map pin with any lucide-style icon inside the pin head
const makePinHtml = (
  bgColor: string,
  borderColor: string,
  innerPaths: string,
  iconStroke: string,
  iconFill = "none",
  scale = 1
) => {
  const w = Math.round(30 * scale);
  const h = Math.round(42 * scale);
  return `<div style="width:${w}px;height:${h}px;filter:drop-shadow(0 2px 5px rgba(0,0,0,0.32));">
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 30 42">
      <path d="M15,1 C7.3,1 1,7.3 1,15 C1,24 15,41 15,41 C15,41 29,24 29,15 C29,7.3 22.7,1 15,1 Z"
        fill="${bgColor}" stroke="${borderColor}" stroke-width="2"/>
      <svg x="3" y="3" width="24" height="24" viewBox="0 0 24 24"
        fill="${iconFill}" stroke="${iconStroke}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        ${innerPaths}
      </svg>
    </svg>
  </div>`;
};

const BABY_PATHS = `
  <path d="M9 12h.01"/>
  <path d="M15 12h.01"/>
  <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/>
  <path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>
`;

const STAR_PATHS = `<polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>`;

const CHECK_PATHS = `<polyline points="20,6 9,17 4,12"/>`;

const BUILDING_PATHS = `
  <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
  <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
  <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
  <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
`;

const defaultIcon = L.divIcon({
  html: makePinHtml("white", "#0d9488", BABY_PATHS, "#0d9488"),
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -42],
  className: "daycare-marker",
});

const selectedIcon = L.divIcon({
  html: makePinHtml("white", "#0d9488", BABY_PATHS, "#0d9488", "none", 1.3),
  iconSize: [39, 55],
  iconAnchor: [20, 54],
  popupAnchor: [0, -55],
  className: "daycare-marker daycare-marker--selected",
});

const userIcon = L.divIcon({
  html: makePinHtml("#0d9488", "#065f46", STAR_PATHS, "white", "white", 1.4),
  iconSize: [42, 59],
  iconAnchor: [21, 58],
  popupAnchor: [0, -59],
  className: "user-location-marker",
});

const workplaceIcon = L.divIcon({
  html: makePinHtml("#7c3aed", "#5b21b6", BUILDING_PATHS, "white"),
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -42],
  className: "workplace-marker",
});

const employerBenefitsIcon = L.divIcon({
  html: makePinHtml("#059669", "#047857", CHECK_PATHS, "white", "none", 1),
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -42],
  className: "employer-benefits-marker",
});

const employerOnSiteIcon = L.divIcon({
  html: makePinHtml("#d97706", "#b45309", STAR_PATHS, "white", "white", 1.1),
  iconSize: [33, 46],
  iconAnchor: [17, 45],
  popupAnchor: [0, -46],
  className: "employer-onsite-marker",
});

L.Marker.prototype.options.icon = defaultIcon;

// =============================================================================
// Utility Functions
// =============================================================================

const formatWorkplaceType = (type: string): string => {
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

// =============================================================================
// Sub-Components
// =============================================================================

interface MapControllerProps {
  pinnedDaycare: Daycare | null;
  userLocation: { lat: number; lng: number };
  routePolyline?: string | null;
  commutePolyline?: string | null;
  userLocations?: Array<{ lat: number; lng: number; name: string }>;
}

function MapClickHandler({ onClick }: { onClick?: () => void }) {
  useMapEvents({ click: () => onClick?.() });
  return null;
}

function MapController({ pinnedDaycare, userLocation, routePolyline, commutePolyline }: MapControllerProps) {
  const map = useMap();

  useEffect(() => {
    if (!pinnedDaycare) {
      // In commute mode, fit to the full corridor; otherwise back out 2 zoom levels
      if (commutePolyline) {
        const points = decodePolyline(commutePolyline);
        if (points.length > 0) {
          map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 14 });
          return;
        }
      }
      map.setZoom(Math.max(map.getZoom() - 2, 13));
      return;
    }

    if (routePolyline) {
      const points = decodePolyline(routePolyline);
      if (points.length > 0) {
        map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 15 });
        return;
      }
    }

    // Fallback before route loads: fit to user + daycare endpoints
    const bounds = L.latLngBounds(
      [userLocation.lat, userLocation.lng],
      [pinnedDaycare.lat, pinnedDaycare.lng],
    );
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
  }, [pinnedDaycare, routePolyline, commutePolyline, userLocation, map]);

  return null;
}

interface DaycareMarkerProps {
  daycare: Daycare;
  isPinned: boolean;
  onDaycareClick: (daycare: Daycare) => void;
}

function DaycareMarker({ daycare, isPinned, onDaycareClick }: DaycareMarkerProps) {
  return (
    <Marker
      position={[daycare.lat, daycare.lng]}
      icon={isPinned ? selectedIcon : defaultIcon}
      eventHandlers={{ click: () => onDaycareClick(daycare) }}
    >
      <Popup>
        <div className="min-w-[200px]">
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-teal-100 text-teal-700 text-xs font-medium px-2 py-0.5 rounded">
              Daycare
            </span>
          </div>
          <h3 className="font-semibold text-gray-900">{daycare.name}</h3>
          <p className="text-sm text-gray-600 mt-1">{daycare.address}</p>
          <div className="flex items-center gap-2 mt-2 text-sm">
            <span className="text-teal-600 font-medium">{daycare.distance} mi</span>
            <span className="text-gray-400">|</span>
            <span className="text-gray-600">Capacity: {daycare.capacity}</span>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

interface WorkplaceMarkerProps {
  workplace: Workplace;
}

function WorkplaceMarker({ workplace }: WorkplaceMarkerProps) {
  return (
    <Marker position={[workplace.lat, workplace.lng]} icon={workplaceIcon}>
      <Popup>
        <div className="min-w-[200px]">
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-purple-100 text-purple-700 text-xs font-medium px-2 py-0.5 rounded">
              Workplace
            </span>
          </div>
          <h3 className="font-semibold text-gray-900">{workplace.name}</h3>
          {workplace.address && workplace.address !== "Address not available" && (
            <p className="text-sm text-gray-600 mt-1">{workplace.address}</p>
          )}
          <div className="flex items-center gap-2 mt-2 text-sm">
            <span className="text-purple-600 font-medium">{workplace.distance} mi</span>
            <span className="text-gray-400">|</span>
            <span className="text-gray-600">{formatWorkplaceType(workplace.type)}</span>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

interface EmployerMarkerProps {
  company: EmployerCompany;
}

function EmployerMarker({ company }: EmployerMarkerProps) {
  const icon = company.benefits.onSiteDaycare ? employerOnSiteIcon : employerBenefitsIcon;

  return (
    <Marker position={[company.location.lat, company.location.lng]} icon={icon}>
      <Popup>
        <div className="min-w-[250px] max-w-[300px]">
          <div className="flex items-center gap-2 mb-2">
            {company.benefits.onSiteDaycare ? (
              <span className="bg-amber-100 text-amber-700 text-xs font-medium px-2 py-0.5 rounded">
                ⭐ On-Site Daycare
              </span>
            ) : (
              <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded">
                👶 Childcare Benefits
              </span>
            )}
          </div>
          <h3 className="font-semibold text-gray-900">{company.name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            {company.industry} • {company.city}
          </p>

          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex flex-wrap gap-1">
              {company.benefits.onSiteDaycare && (
                <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded">
                  On-Site Daycare
                </span>
              )}
              {company.benefits.backupCare && (
                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Backup Care</span>
              )}
              {company.benefits.childcareSubsidy && (
                <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded">
                  Childcare Subsidy
                </span>
              )}
              {company.benefits.flexibleSchedule && (
                <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded">
                  Flexible Schedule
                </span>
              )}
            </div>
            <p className="text-gray-600 mt-1">
              <span className="font-medium">Parental Leave:</span> {company.benefits.parentalLeave}
            </p>
          </div>

          <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
            <span className="text-green-600 font-medium text-sm">{company.distance} mi</span>
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-teal-600 hover:text-teal-700 font-medium"
            >
              View Benefits →
            </a>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function DaycareMap({
  daycares,
  workplaces = [],
  employerCompanies = [],
  userLocation,
  userLocations,
  pinnedDaycare,
  routePolyline,
  commutePolyline,
  isCommuteMode = false,
  onDaycareClick,
  onMapClick,
  radiusMiles,
}: DaycareMapProps) {
  const radiusMeters = radiusMiles * MILES_TO_METERS;
  const resolvedLocations = userLocations ?? [{ ...userLocation, name: "Your Location" }];
  const multipleLocations = resolvedLocations.length > 1;

  return (
    <MapContainer
      center={[userLocation.lat, userLocation.lng]}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom={true}
      attributionControl={false}
    >
      <AttributionControl prefix='<a href="https://leafletjs.com">Leaflet</a>' />
      <TileLayer attribution={TILE_LAYER_ATTRIBUTION} url={TILE_LAYER_URL} />

      <MapController pinnedDaycare={pinnedDaycare} userLocation={userLocation} routePolyline={routePolyline} commutePolyline={commutePolyline} userLocations={userLocations} />
      <MapClickHandler onClick={onMapClick} />

      {/* Commute corridor polyline (home → work) */}
      {commutePolyline && (
        <Polyline
          positions={decodePolyline(commutePolyline)}
          pathOptions={{ color: "#0d9488", weight: 6, opacity: 0.25, dashArray: "10, 8" }}
        />
      )}

      {/* Pinned daycare route polyline */}
      {routePolyline && (
        <Polyline
          positions={decodePolyline(routePolyline)}
          pathOptions={{ color: "#0d9488", weight: 5, opacity: 0.7 }}
        />
      )}

      {/* Search radius circles — hidden in commute mode */}
      {!isCommuteMode && resolvedLocations.map((loc, i) => (
        <Circle
          key={i}
          center={[loc.lat, loc.lng]}
          radius={radiusMeters}
          pathOptions={{
            color: "#0d9488",
            fillColor: "#0d9488",
            fillOpacity: multipleLocations ? 0.07 : 0.1,
            weight: 2,
          }}
        />
      ))}

      {/* User location markers — one per location */}
      {resolvedLocations.map((loc, i) => (
        <Marker key={i} position={[loc.lat, loc.lng]} icon={userIcon}>
          <Popup>
            <div className="text-sm font-medium">{loc.name}</div>
          </Popup>
        </Marker>
      ))}

      {/* Workplace markers */}
      {workplaces.map((workplace) => (
        <WorkplaceMarker key={workplace.id} workplace={workplace} />
      ))}

      {/* Employer benefits markers */}
      {employerCompanies.map((company) => (
        <EmployerMarker key={company.name} company={company} />
      ))}

      {/* Daycare markers */}
      {daycares.map((daycare) => (
        <DaycareMarker
          key={daycare.id}
          daycare={daycare}
          isPinned={pinnedDaycare?.id === daycare.id}
          onDaycareClick={onDaycareClick}
        />
      ))}
    </MapContainer>
  );
}
