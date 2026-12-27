// transportRoutes.ts — Two real bus routes and 8 sheltered stops with timetables across Town, East, and Stadium
import type { BusStop } from './livedInWorld';

export interface TimedBusStop extends BusStop {
  label: string;
  routeId: 'route_inner' | 'route_express';
  headwayMin: number;
  offsetMin: number;
}

export interface RouteWaypoint {
  x: number;
  z: number;
}

export const BUS_STOPS_8: TimedBusStop[] = [
  // Route 1: Town Inner Ring (4 stops)
  { id: 'stop_square_s', label: 'Square South', x: 0, z: 29.2, roadAxis: 'h', roadCoord: 24, dir: 1, routeId: 'route_inner', headwayMin: 20, offsetMin: 0 },
  { id: 'stop_east', label: 'Hospital East', x: 29.2, z: 0, roadAxis: 'v', roadCoord: 24, dir: -1, routeId: 'route_inner', headwayMin: 20, offsetMin: 5 },
  { id: 'stop_square_n', label: 'Vij Mart North', x: 0, z: -29.2, roadAxis: 'h', roadCoord: -24, dir: -1, routeId: 'route_inner', headwayMin: 20, offsetMin: 10 },
  { id: 'stop_west', label: 'Vijtech West', x: -29.2, z: 0, roadAxis: 'v', roadCoord: -24, dir: 1, routeId: 'route_inner', headwayMin: 20, offsetMin: 15 },
  // Route 2: East & Stadium Express (4 stops)
  { id: 'stop_vmc', label: 'VMC Civic Stop', x: 112.4, z: 12, roadAxis: 'v', roadCoord: 108, dir: -1, routeId: 'route_express', headwayMin: 30, offsetMin: 0 },
  { id: 'stop_fuel', label: 'East Blvd / Fuel', x: 162.4, z: -27, roadAxis: 'v', roadCoord: 158, dir: 1, routeId: 'route_express', headwayMin: 30, offsetMin: 8 },
  { id: 'stop_motors', label: 'Vij Motors Stop', x: 103.6, z: 44, roadAxis: 'v', roadCoord: 108, dir: 1, routeId: 'route_express', headwayMin: 30, offsetMin: 16 },
  { id: 'stop_stadium', label: 'Cricket Stadium', x: 8, z: 106.4, roadAxis: 'h', roadCoord: 100, dir: 1, routeId: 'route_express', headwayMin: 30, offsetMin: 22 },
];

export const INNER_ROUTE_LOOP: RouteWaypoint[] = [
  { x: -25.8, z: 25.8 }, { x: 25.8, z: 25.8 }, { x: 25.8, z: -25.8 }, { x: -25.8, z: -25.8 },
];

export const EXPRESS_ROUTE_LOOP: RouteWaypoint[] = [
  { x: 106.2, z: 66.2 }, { x: 106.2, z: -66.2 }, { x: 156.2, z: -66.2 },
  { x: 156.2, z: 66.2 }, { x: 2, z: 66.2 }, { x: 2, z: 98.2 }, { x: 74, z: 98.2 }, { x: 74, z: 66.2 },
];

export function nextArrivalMinutes(stop: TimedBusStop, currentHour: number): number {
  const totalMin = Math.floor(currentHour * 60);
  const mod = (totalMin - stop.offsetMin + stop.headwayMin * 100) % stop.headwayMin;
  return mod === 0 ? 0 : stop.headwayMin - mod;
}
