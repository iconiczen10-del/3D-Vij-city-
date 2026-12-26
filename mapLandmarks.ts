// mapLandmarks.ts — Zone and bus-stop landmark metadata for interactive map cards and markers
import { STADIUM_BOUNDS, STADIUM_CENTER, STADIUM_PARKING_BOUNDS } from './cricketConfig';
import type { BusStop } from './livedInWorld';
import { EAST_PARK_BOUNDS, MARKET_BOUNDS, PWD_YARD_BOUNDS, VMC_PARKING_BOUNDS } from './townExpansionConfig';
import type { TownPlan } from './types';

export interface MapLandmarkInfo {
  id: string;
  name: string;
  kind: 'square' | 'park' | 'water' | 'market' | 'yard' | 'parking' | 'bus_stop';
  x: number;
  z: number;
  radius: number;
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
  description: string;
  details: string[];
}

const STOP_NAMES: Record<string, string> = {
  stop_square_s: 'Central Square South Stop',
  stop_square_n: 'Central Square North Stop',
  stop_west: 'West Main St Stop',
  stop_east: 'East Main St Stop',
  stop_stadium: 'Cricket Stadium Stop',
};

export function buildMapLandmarks(plan: TownPlan, busStops: BusStop[]): MapLandmarkInfo[] {
  const list: MapLandmarkInfo[] = [
    {
      id: 'lm_square', name: 'Central Square', kind: 'square', x: 0, z: 0, radius: 14,
      minX: plan.square.minX, maxX: plan.square.maxX, minZ: plan.square.minZ, maxZ: plan.square.maxZ,
      description: 'Cobblestone civic plaza at the heart of Vij Town with a central fountain and benches.',
      details: ['Fountain centerpiece', 'Bench seating', 'Joggers loop'],
    },
    {
      id: 'lm_park', name: 'Town Park', kind: 'park', x: 51, z: -46.5, radius: 18,
      minX: plan.park.minX, maxX: plan.park.maxX, minZ: plan.park.minZ, maxZ: plan.park.maxZ,
      description: 'Landscaped neighborhood park with a tranquil pond, gazebo, walking paths, and benches.',
      details: ['Scenic pond', 'Park gazebo', 'Walking loop'],
    },
    {
      id: 'lm_yard', name: 'Gas Plant Yard', kind: 'yard', x: -57, z: 46, radius: 12,
      minX: plan.yard.minX, maxX: plan.yard.maxX, minZ: plan.yard.minZ, maxZ: plan.yard.maxZ,
      description: 'Fenced industrial utility yard connected to town power and gas infrastructure.',
      details: ['Restricted industrial perimeter', 'South utility gate'],
    },
    {
      id: 'lm_epark', name: 'East Community Park', kind: 'park', x: 134, z: -9, radius: 10,
      minX: EAST_PARK_BOUNDS.minX, maxX: EAST_PARK_BOUNDS.maxX, minZ: EAST_PARK_BOUNDS.minZ, maxZ: EAST_PARK_BOUNDS.maxZ,
      description: 'Community green space linking the Public Works zone and VMC HQ.',
      details: ['Central walkway', 'Shaded benches'],
    },
    {
      id: 'lm_market', name: 'Neighbourhood Market Plaza', kind: 'market', x: 133, z: 36.5, radius: 11,
      minX: MARKET_BOUNDS.minX, maxX: MARKET_BOUNDS.maxX, minZ: MARKET_BOUNDS.minZ, maxZ: MARKET_BOUNDS.maxZ,
      description: 'Open-air market plaza with four canopy stalls serving the East Quarter.',
      details: ['4 canopy stalls', 'Civic waste bins'],
    },
    {
      id: 'lm_pwd_yard', name: 'PWD Maintenance Yard', kind: 'yard', x: 133.5, z: -38, radius: 10,
      minX: PWD_YARD_BOUNDS.minX, maxX: PWD_YARD_BOUNDS.maxX, minZ: PWD_YARD_BOUNDS.minZ, maxZ: PWD_YARD_BOUNDS.maxZ,
      description: 'Public Works staging yard for municipal road repairs and sanitation rounds.',
      details: ['Service truck bay', 'Field crew depot'],
    },
    {
      id: 'lm_vmc_park', name: 'VMC Parking Bay', kind: 'parking', x: 119.5, z: 6, radius: 6,
      minX: VMC_PARKING_BOUNDS.minX, maxX: VMC_PARKING_BOUNDS.maxX, minZ: VMC_PARKING_BOUNDS.minZ, maxZ: VMC_PARKING_BOUNDS.maxZ,
      description: 'Municipal visitor and service parking beside Vij Municipal Corp. HQ.',
      details: ['Direct Civic Ave access'],
    },
    {
      id: 'lm_stadium', name: 'Vij Cricket Stadium', kind: 'park', x: STADIUM_CENTER.x, z: STADIUM_CENTER.z, radius: 28,
      minX: STADIUM_BOUNDS.minX, maxX: STADIUM_BOUNDS.maxX, minZ: STADIUM_BOUNDS.minZ, maxZ: STADIUM_BOUNDS.maxZ,
      description: '100-seat 4-a-side cricket stadium with oval turf outfield, pavilion dressing rooms, floodlights, scoreboard, and outdoor nets.',
      details: ['100 real seats (4 stands × 25)', 'Covered Main Stand & Pavilion', 'Fixtures: Wed & Sat 5:00 PM'],
    },
    {
      id: 'lm_stadium_parking', name: 'Stadium Parking Bay', kind: 'parking', x: -31, z: 117, radius: 8,
      minX: STADIUM_PARKING_BOUNDS.minX, maxX: STADIUM_PARKING_BOUNDS.maxX, minZ: STADIUM_PARKING_BOUNDS.minZ, maxZ: STADIUM_PARKING_BOUNDS.maxZ,
      description: 'Spectator and team parking west of the main stadium gate.',
      details: ['Direct Stadium Frontage Rd access'],
    },
  ];
  for (const st of busStops) {
    list.push({
      id: st.id, name: STOP_NAMES[st.id] ?? 'Town Bus Stop', kind: 'bus_stop', x: st.x, z: st.z, radius: 3.5,
      description: 'Marked inner-ring transit shelter served by the Vij Town Bus.',
      details: ['Inner ring loop', 'Covered bench shelter'],
    });
  }
  return list;
}
