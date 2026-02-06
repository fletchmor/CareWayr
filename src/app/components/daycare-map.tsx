import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import "leaflet-routing-machine";
import type { Daycare } from "./daycare-card";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LRouting = (L as any).Routing;

// Workplace type
export interface Workplace {
  id: string;
  name: string;
  type: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
}

// Employer with childcare benefits type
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

// Fix for default marker icons in Leaflet with bundlers
const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const selectedIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [30, 49],
  iconAnchor: [15, 49],
  popupAnchor: [1, -40],
  shadowSize: [49, 49],
  className: "selected-marker",
});

// Custom icon for user location
const userIcon = L.divIcon({
  html: `<div style="background-color: #0d9488; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  className: "user-location-marker",
});

// Custom icon for workplaces (purple circle with building emoji)
const workplaceIcon = L.divIcon({
  html: `<div style="background-color: #7c3aed; width: 28px; height: 28px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); color: white; font-size: 14px; line-height: 28px; text-align: center;">🏢</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
  className: "workplace-marker",
});

// Custom icon for employers with childcare benefits (green circle with baby emoji)
const employerBenefitsIcon = L.divIcon({
  html: `<div style="background-color: #059669; width: 32px; height: 32px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.4); color: white; font-size: 16px; line-height: 32px; text-align: center;">👶</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
  className: "employer-benefits-marker",
});

// Icon for employers with on-site daycare (gold star)
const employerOnSiteIcon = L.divIcon({
  html: `<div style="background-color: #d97706; width: 34px; height: 34px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.4); color: white; font-size: 18px; line-height: 34px; text-align: center;">⭐</div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -17],
  className: "employer-onsite-marker",
});

L.Marker.prototype.options.icon = defaultIcon;

// Format workplace type for display (e.g., "tax_advisor" -> "Tax Advisor")
const formatWorkplaceType = (type: string): string => {
  return type
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

interface DaycareMapProps {
  daycares: Daycare[];
  workplaces?: Workplace[];
  employerCompanies?: EmployerCompany[];
  userLocation: { lat: number; lng: number };
  selectedDaycare: Daycare | null;
  pinnedDaycare: Daycare | null;
  onDaycareClick: (daycare: Daycare) => void;
  radiusMiles: number;
}

// Component to handle routing
function RoutingControl({
  userLocation,
  pinnedDaycare,
}: {
  userLocation: { lat: number; lng: number };
  pinnedDaycare: Daycare | null;
}) {
  const map = useMap();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const routingControlRef = useRef<any>(null);

  useEffect(() => {
    if (!map || !LRouting) return;

    // Remove existing routing control
    if (routingControlRef.current) {
      map.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }

    // Add new routing if we have a pinned daycare
    if (pinnedDaycare) {
      const control = LRouting.control({
        waypoints: [
          L.latLng(userLocation.lat, userLocation.lng),
          L.latLng(pinnedDaycare.lat, pinnedDaycare.lng),
        ],
        routeWhileDragging: false,
        addWaypoints: false,
        fitSelectedRoutes: false,
        showAlternatives: false,
        lineOptions: {
          styles: [{ color: "#0d9488", weight: 5, opacity: 0.7 }],
          extendToWaypoints: true,
          missingRouteTolerance: 0,
        },
        // Hide the default markers since we have our own
        createMarker: () => null,
      });

      control.addTo(map);
      routingControlRef.current = control;
    }

    return () => {
      if (routingControlRef.current) {
        map.removeControl(routingControlRef.current);
        routingControlRef.current = null;
      }
    };
  }, [map, pinnedDaycare, userLocation]);

  return null;
}

// Component to handle map view when no daycare is pinned
function MapController({
  pinnedDaycare,
  userLocation
}: {
  pinnedDaycare: Daycare | null;
  userLocation: { lat: number; lng: number };
}) {
  const map = useMap();

  useEffect(() => {
    if (!pinnedDaycare) {
      map.setView([userLocation.lat, userLocation.lng], 11);
    }
  }, [pinnedDaycare, userLocation, map]);

  return null;
}

// Custom daycare marker that centers map on click
function DaycareMarker({
  daycare,
  isPinned,
  onDaycareClick,
}: {
  daycare: Daycare;
  isPinned: boolean;
  onDaycareClick: (daycare: Daycare) => void;
}) {
  const map = useMap();

  const handleClick = () => {
    onDaycareClick(daycare);
    // Center the map on this daycare
    setTimeout(() => {
      map.setView([daycare.lat, daycare.lng], map.getZoom());
    }, 50);
  };

  return (
    <Marker
      position={[daycare.lat, daycare.lng]}
      icon={isPinned ? selectedIcon : defaultIcon}
      eventHandlers={{
        click: handleClick,
      }}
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

export function DaycareMap({
  daycares,
  workplaces = [],
  employerCompanies = [],
  userLocation,
  selectedDaycare,
  pinnedDaycare,
  onDaycareClick,
  radiusMiles,
}: DaycareMapProps) {
  const radiusMeters = radiusMiles * 1609.34;

  return (
    <MapContainer
      center={[userLocation.lat, userLocation.lng]}
      zoom={11}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png"
      />

      <MapController pinnedDaycare={pinnedDaycare} userLocation={userLocation} />
      <RoutingControl userLocation={userLocation} pinnedDaycare={pinnedDaycare} />

      {/* Search radius circle */}
      <Circle
        center={[userLocation.lat, userLocation.lng]}
        radius={radiusMeters}
        pathOptions={{
          color: "#0d9488",
          fillColor: "#0d9488",
          fillOpacity: 0.1,
          weight: 2,
        }}
      />

      {/* User location marker */}
      <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
        <Popup>
          <div className="text-sm font-medium">Your Location</div>
        </Popup>
      </Marker>

      {/* Workplace markers (purple) */}
      {workplaces.map((workplace) => (
        <Marker
          key={workplace.id}
          position={[workplace.lat, workplace.lng]}
          icon={workplaceIcon}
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
      ))}

      {/* Employer benefits markers (green/gold) */}
      {employerCompanies.map((company) => (
        <Marker
          key={company.name}
          position={[company.location.lat, company.location.lng]}
          icon={company.benefits.onSiteDaycare ? employerOnSiteIcon : employerBenefitsIcon}
        >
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
              <p className="text-sm text-gray-500 mt-0.5">{company.industry} • {company.city}</p>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex flex-wrap gap-1">
                  {company.benefits.onSiteDaycare && (
                    <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded">On-Site Daycare</span>
                  )}
                  {company.benefits.backupCare && (
                    <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Backup Care</span>
                  )}
                  {company.benefits.childcareSubsidy && (
                    <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded">Childcare Subsidy</span>
                  )}
                  {company.benefits.flexibleSchedule && (
                    <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded">Flexible Schedule</span>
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
