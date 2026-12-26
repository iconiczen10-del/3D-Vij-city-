// furnitureCricket.ts — Furnish every Vij Cricket Board HQ room including empty trophy cases, indoor nets, and Vij Supercomputer
import type { PlaceFn } from './furnitureHome';
import type { RoomData } from './interiorTypes';
import type { Rng } from './rng';

export function furnishCricketRoom(rm: RoomData, _rng: Rng, place: PlaceFn): void {
  const cx = rm.centerX;
  const cz = rm.centerZ;
  const minX = rm.minX;
  const maxX = rm.maxX;
  const minZ = rm.minZ;
  const maxZ = rm.maxZ;

  switch (rm.kind) {
    case 'cricket_lobby':
      place(rm, 'receptionDesk', cx, minZ + 1.35, 3.0, 0.9, 0, true, 'Board Reception Desk', '#3c4a42', { dx: 0, dz: -0.9, yaw: 0, role: 'work' });
      place(rm, 'trophyCabinet', minX + 1.5, minZ + 0.55, 2.2, 0.62, 0, true, 'Trophy Cabinet (Empty — Awaiting First Champion)');
      place(rm, 'jerseyDisplay', maxX - 1.45, minZ + 0.55, 2.0, 0.45, 0, true, 'Team Jerseys — Falcons & Titans');
      place(rm, 'bigScreen', cx, minZ + 0.28, 2.6, 0.16, 0, true, 'Fixtures & League Screen');
      place(rm, 'waitingBench', minX + 1.7, maxZ - 1.6, 2.2, 0.72, Math.PI, true, 'Lobby Bench', undefined, { dx: 0, dz: 0.75, yaw: 0, role: 'leisure' });
      place(rm, 'waitingBench', maxX - 1.7, maxZ - 1.6, 2.2, 0.72, Math.PI, true, 'Lobby Bench');
      return;

    case 'museum':
      place(rm, 'trophyCabinet', cx - 1.3, minZ + 0.55, 1.9, 0.62, 0, true, 'Historic Trophy Case (Empty)');
      place(rm, 'milestoneBatRack', cx + 1.4, minZ + 0.55, 1.9, 0.55, 0, true, 'Milestone Bats Rack (Awaiting First 50 / 100)');
      place(rm, 'jerseyDisplay', minX + 0.45, cz, 0.45, 2.4, Math.PI / 2, true, 'Heritage Jersey Wall');
      place(rm, 'displayPlinth', cx, cz + 0.4, 1.2, 1.2, 0, true, 'Match Ball Display Case (Empty)');
      place(rm, 'waitingBench', cx, maxZ - 1.15, 2.0, 0.68, Math.PI, true, 'Museum Bench');
      return;

    case 'ticket_merch':
      place(rm, 'checkoutCounter', cx, minZ + 1.45, 2.8, 0.88, 0, true, 'Ticket & Merchandise Counter', undefined, { dx: 0, dz: -0.9, yaw: 0, role: 'work' });
      place(rm, 'jerseyDisplay', maxX - 0.45, cz + 0.4, 0.45, 2.6, -Math.PI / 2, true, 'Replica Jerseys & Caps');
      place(rm, 'shopShelf', cx, maxZ - 0.65, 2.8, 0.58, Math.PI, true, 'Bats, Pads & Helmets Shelf');
      return;

    case 'indoor_nets':
      place(rm, 'indoorNetCage', cx, cz - 0.2, 5.2, 3.6, 0, false, 'Indoor Practice Net');
      place(rm, 'bowlingMachine', cx, minZ + 1.25, 0.85, 0.9, 0, true, 'Bowling Machine (Press E to Face Ball)');
      place(rm, 'helmetRack', minX + 0.52, cz, 0.52, 2.4, Math.PI / 2, true, 'Helmet & Pad Rack');
      place(rm, 'milestoneBatRack', maxX - 0.55, cz + 0.4, 0.55, 2.0, -Math.PI / 2, true, 'Practice Bat Rack');
      return;

    case 'physio_gym':
      place(rm, 'hospitalBed', minX + 1.5, minZ + 1.35, 1.0, 2.0, 0, true, 'Physio Treatment Table', undefined, { dx: 0.9, dz: 0, yaw: -Math.PI / 2, role: 'work' });
      place(rm, 'gymRack', maxX - 1.45, minZ + 1.0, 2.0, 1.1, 0, true, 'Strength & Weights Rack');
      place(rm, 'waitingBench', cx, maxZ - 1.2, 2.1, 0.68, Math.PI, true, 'Recovery Stretch Bench');
      place(rm, 'filingCabinet', minX + 0.6, maxZ - 0.8, 0.85, 0.52, 0, true, 'Injury & Fitness Records');
      return;

    case 'data_centre':
      place(rm, 'serverRack', cx - 1.35, minZ + 0.95, 0.88, 0.92, 0, true, 'Vij Supercomputer Node A');
      place(rm, 'serverRack', cx, minZ + 0.95, 0.88, 0.92, 0, true, 'Vij Supercomputer Node B');
      place(rm, 'serverRack', cx + 1.35, minZ + 0.95, 0.88, 0.92, 0, true, 'Vij Supercomputer Node C');
      place(rm, 'coolingUnit', maxX - 0.72, cz + 0.8, 0.75, 1.6, -Math.PI / 2, true, 'Precision Cooling Unit');
      place(rm, 'controlConsole', cx - 0.45, maxZ - 1.2, 2.4, 0.82, Math.PI, true, 'Supercomputer Terminal (Powered by GJ Electricity)', undefined, { dx: 0, dz: 0.85, yaw: 0, role: 'work' });
      place(rm, 'bigScreen', cx, minZ + 0.25, 3.0, 0.14, 0, true, 'Supercomputer Records Display');
      return;

    case 'chairman_office':
      place(rm, 'execDesk', cx, cz - 0.8, 2.2, 1.0, 0, true, "Chairman's Desk", undefined, { dx: 0, dz: -0.9, yaw: 0, role: 'work' });
      place(rm, 'trophyCabinet', minX + 1.4, minZ + 0.55, 1.9, 0.6, 0, true, 'Championship Cabinet (Empty)');
      place(rm, 'bookcase', maxX - 0.5, minZ + 1.7, 0.55, 2.2, -Math.PI / 2, true, 'Board Charter & Laws');
      place(rm, 'waitingBench', cx - 0.8, maxZ - 1.3, 2.0, 0.68, Math.PI, true, 'Balcony Overlook Lounge');
      return;

    case 'board_room':
      place(rm, 'conferenceTable', cx - 1.0, cz + 0.1, 4.6, 1.9, 0, true, 'Board Decision Table');
      place(rm, 'bigScreen', minX + 0.3, cz, 0.18, 2.8, Math.PI / 2, true, 'Season Budget & Fixtures Screen');
      place(rm, 'waitingBench', cx + 2.8, maxZ - 1.15, 2.4, 0.68, Math.PI, true, 'Visitors Bench');
      return;

    case 'analysis_room':
      place(rm, 'bigScreen', cx, minZ + 0.28, 3.2, 0.16, 0, true, 'Pitch Map & Shot Chart Wall');
      place(rm, 'officeDesk', cx - 1.5, cz + 0.6, 1.5, 0.78, 0, true, 'Analyst Workstation', undefined, { dx: 0, dz: -0.8, yaw: 0, role: 'work' });
      place(rm, 'officeDesk', cx + 1.5, cz + 0.6, 1.5, 0.78, 0, true, 'Coach Planning Desk');
      return;

    case 'umpires_room':
      place(rm, 'officeDesk', cx, minZ + 1.15, 1.8, 0.8, 0, true, 'Match Referee Desk');
      place(rm, 'helmetRack', minX + 0.52, cz, 0.52, 2.0, Math.PI / 2, true, 'Umpire Light Meters & Hats');
      place(rm, 'waitingBench', cx, maxZ - 1.1, 2.2, 0.68, Math.PI, true, 'Umpires Bench');
      return;

    case 'press_room':
      place(rm, 'officeDesk', cx - 1.0, minZ + 1.35, 1.6, 0.78, 0, true, 'Accounts Desk');
      place(rm, 'officeDesk', cx + 1.1, minZ + 1.35, 1.6, 0.78, 0, true, 'Media & Press Desk');
      place(rm, 'filingCabinet', maxX - 0.62, maxZ - 0.85, 0.9, 0.55, -Math.PI / 2, true, 'Match Ledger & Contracts');
      place(rm, 'waitingBench', cx - 0.6, maxZ - 1.15, 2.2, 0.68, Math.PI, true, 'Press Briefing Seating');
      return;

    default:
      place(rm, 'officeDesk', cx, cz, 1.5, 0.8, 0, true, 'Cricket Office Desk');
  }
}
