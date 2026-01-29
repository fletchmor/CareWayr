import * as L from "leaflet";

declare module "leaflet" {
  namespace Routing {
    interface ControlOptions {
      waypoints: L.LatLng[];
      routeWhileDragging?: boolean;
      addWaypoints?: boolean;
      fitSelectedRoutes?: boolean;
      showAlternatives?: boolean;
      lineOptions?: {
        styles?: Array<{ color: string; weight: number; opacity: number }>;
        extendToWaypoints?: boolean;
        missingRouteTolerance?: number;
      };
      createMarker?: (i: number, waypoint: L.LatLng, n: number) => L.Marker | null;
      show?: boolean;
    }

    interface Control extends L.Control {
      getPlan(): Plan;
      getRouter(): IRouter;
      setWaypoints(waypoints: L.LatLng[]): this;
    }

    interface Plan {}
    interface IRouter {}

    function control(options: ControlOptions): Control;
  }
}
