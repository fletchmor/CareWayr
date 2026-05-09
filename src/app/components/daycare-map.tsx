import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, Circle, Polyline, AttributionControl, ZoomControl } from "react-leaflet";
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
  onEmployerBenefitsClick?: (company: EmployerCompany) => void;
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
  '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Routing by <a href="https://project-osrm.org/">OSRM</a> | Geocoding by <a href="https://developers.google.com/maps">Google</a>';

// =============================================================================
// Map Icons
// =============================================================================

// Builds an SVG map pin with a raster image inside the pin head
const makePinHtmlWithImage = (
  bgColor: string,
  borderColor: string,
  imgSrc: string,
  scale = 1,
  multiply = true
) => {
  const w = Math.round(30 * scale);
  const h = Math.round(42 * scale);
  return `<div style="width:${w}px;height:${h}px;filter:drop-shadow(0 2px 5px rgba(0,0,0,0.32));">
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 30 42">
      <defs>
        <clipPath id="pin-img-clip">
          <circle cx="15" cy="14" r="12"/>
        </clipPath>
      </defs>
      <path d="M15,1 C7.3,1 1,7.3 1,15 C1,24 15,41 15,41 C15,41 29,24 29,15 C29,7.3 22.7,1 15,1 Z"
        fill="${bgColor}" stroke="${borderColor}" stroke-width="2"/>
      <image href="${imgSrc}" x="2" y="2" width="26" height="26"
        preserveAspectRatio="xMidYMid meet" clip-path="url(#pin-img-clip)"${multiply ? ' style="mix-blend-mode:multiply"' : ''}/>
    </svg>
  </div>`;
};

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

const STAR_PATHS = `<polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>`;


const defaultIcon = L.divIcon({
  html: makePinHtmlWithImage("white", "#0d9488", "/updated-baby.png"),
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -42],
  className: "daycare-marker",
});

const selectedIcon = L.divIcon({
  html: makePinHtmlWithImage("white", "#0d9488", "/updated-baby.png", 1.3),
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
  html: makePinHtmlWithImage("white", "#7c3aed", "/businesses.png"),
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -42],
  className: "workplace-marker",
});

// White background with orange outline — distinct from teal daycare and purple workplace pins
const employerBenefitsIcon = L.divIcon({
  html: makePinHtmlWithImage("white", "#f97316", "/businesses-benefits.png"),
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -42],
  className: "employer-benefits-marker",
});

// Solid amber background with star — distinct from both daycares and employer benefits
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
}

function MapClickHandler({
  onClick,
  pinnedDaycare,
  zoomedInRef,
  commutePolyline,
}: {
  onClick?: () => void;
  pinnedDaycare: Daycare | null;
  zoomedInRef: MutableRefObject<boolean>;
  commutePolyline?: string | null;
}) {
  const map = useMap();
  useMapEvents({
    click: () => {
      if (!pinnedDaycare && zoomedInRef.current) {
        zoomedInRef.current = false;
        if (commutePolyline) {
          const points = decodePolyline(commutePolyline);
          if (points.length > 0) {
            map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 14 });
          }
        } else {
          map.setZoom(Math.max(map.getZoom() - 2, 13));
        }
      }
      onClick?.();
    },
  });
  return null;
}

function MapController({ pinnedDaycare, userLocation, routePolyline, commutePolyline }: MapControllerProps) {
  const map = useMap();
  const prevUserLocationRef = useRef(userLocation);
  const prevCommutePolylineRef = useRef(commutePolyline);

  useEffect(() => {
    const userLocationChanged =
      prevUserLocationRef.current.lat !== userLocation.lat ||
      prevUserLocationRef.current.lng !== userLocation.lng;
    const wasCommute = !!prevCommutePolylineRef.current;
    prevUserLocationRef.current = userLocation;
    prevCommutePolylineRef.current = commutePolyline;

    if (!pinnedDaycare) {
      if (commutePolyline) {
        const points = decodePolyline(commutePolyline);
        if (points.length > 0) {
          map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 14 });
          return;
        }
      }
      // Re-center when location changed or transitioning out of commute mode
      if (userLocationChanged || wasCommute) {
        map.setView([userLocation.lat, userLocation.lng], 13);
      } else {
        map.setZoom(Math.max(map.getZoom() - 2, 13));
      }
      return;
    }

    map.flyTo([pinnedDaycare.lat, pinnedDaycare.lng], 15, { animate: true, duration: 0.6 });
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
            <span className="text-gray-600">Capacity: {daycare.capacity || "Unavailable"}</span>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

interface WorkplaceMarkerProps {
  workplace: Workplace;
  zoomedInRef: MutableRefObject<boolean>;
}

function WorkplaceMarker({ workplace, zoomedInRef }: WorkplaceMarkerProps) {
  const map = useMap();
  return (
    <Marker
      position={[workplace.lat, workplace.lng]}
      icon={workplaceIcon}
      eventHandlers={{ click: () => { zoomedInRef.current = true; map.flyTo([workplace.lat, workplace.lng], 15, { animate: true, duration: 0.6 }); } }}
    >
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
  zoomedInRef: MutableRefObject<boolean>;
  onEmployerBenefitsClick?: (company: EmployerCompany) => void;
}

function EmployerMarker({ company, zoomedInRef, onEmployerBenefitsClick }: EmployerMarkerProps) {
  const map = useMap();
  const icon = company.benefits.onSiteDaycare ? employerOnSiteIcon : employerBenefitsIcon;

  return (
    <Marker
      position={[company.location.lat, company.location.lng]}
      icon={icon}
      eventHandlers={{ click: () => { zoomedInRef.current = true; map.flyTo([company.location.lat, company.location.lng], 15, { animate: true, duration: 0.6 }); } }}
    >
      <Popup>
        <div className="min-w-[200px]">
          <div className="flex items-center gap-2 mb-1">
            {company.benefits.onSiteDaycare ? (
              <span className="bg-amber-100 text-amber-700 text-xs font-medium px-2 py-0.5 rounded">
                On-Site Daycare
              </span>
            ) : (
              <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded">
                Childcare Benefits
              </span>
            )}
          </div>
          <h3 className="font-semibold text-gray-900">{company.name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{company.industry} • {company.city}</p>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
            <span className="text-green-600 font-medium text-sm">{company.distance} mi</span>
            {onEmployerBenefitsClick ? (
              <button
                type="button"
                onClick={() => onEmployerBenefitsClick(company)}
                className="text-xs text-teal-600 hover:text-teal-700 font-medium"
              >
                View Benefits →
              </button>
            ) : (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-teal-600 hover:text-teal-700 font-medium"
              >
                View Benefits →
              </a>
            )}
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
  onEmployerBenefitsClick,
}: DaycareMapProps) {
  const radiusMeters = radiusMiles * MILES_TO_METERS;
  const resolvedLocations = userLocations ?? [{ ...userLocation, name: "Your Location" }];
  const multipleLocations = resolvedLocations.length > 1;
  const zoomedInRef = useRef(false);

  return (
    <MapContainer
      center={[userLocation.lat, userLocation.lng]}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom={true}
      attributionControl={false}
      zoomControl={false}
    >
      <AttributionControl prefix='<a href="https://leafletjs.com">Leaflet</a>' />
      <ZoomControl position="bottomright" />
      <TileLayer attribution={TILE_LAYER_ATTRIBUTION} url={TILE_LAYER_URL} />

      <MapController pinnedDaycare={pinnedDaycare} userLocation={userLocation} routePolyline={routePolyline} commutePolyline={commutePolyline} />
      <MapClickHandler onClick={onMapClick} pinnedDaycare={pinnedDaycare} zoomedInRef={zoomedInRef} commutePolyline={commutePolyline} />

      {/* Commute corridor polyline (home → work) */}
      {commutePolyline && (
        <>
          <Polyline
            positions={decodePolyline(commutePolyline)}
            pathOptions={{ color: "white", weight: 6, opacity: 0.6 }}
          />
          <Polyline
            positions={decodePolyline(commutePolyline)}
            pathOptions={{ color: "#f97316", weight: 3, opacity: 0.9, dashArray: "10 7" }}
          />
        </>
      )}

      {/* Pinned daycare route polyline */}
      {routePolyline && (
        <>
          <Polyline
            positions={decodePolyline(routePolyline)}
            pathOptions={{ color: "white", weight: 5, opacity: 0.5 }}
          />
          <Polyline
            positions={decodePolyline(routePolyline)}
            pathOptions={{ color: "#f97316", weight: 3, opacity: 0.8, dashArray: "10 7" }}
          />
        </>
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
        <WorkplaceMarker key={workplace.id} workplace={workplace} zoomedInRef={zoomedInRef} />
      ))}

      {/* Employer benefits markers */}
      {employerCompanies.map((company) => (
        <EmployerMarker
          key={company.name}
          company={company}
          zoomedInRef={zoomedInRef}
          onEmployerBenefitsClick={onEmployerBenefitsClick}
        />
      ))}

      {/* Daycare markers */}
      {daycares.filter(d => typeof d.lat === 'number' && typeof d.lng === 'number' && isFinite(d.lat) && isFinite(d.lng)).map((daycare) => (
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
