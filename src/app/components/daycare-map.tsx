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
