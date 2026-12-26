// interiorCricketRooms.ts — 2-floor room blueprint for Vij Cricket Board HQ and Data Centre
import type { FloorPlanSpec, RoomBlueprint } from './interiorRooms';
import type { BuildingData } from './types';

export function planCricketHqFloor(
  _b: BuildingData,
  floor: number,
  xMin: number,
  xMax: number,
  hd: number,
  splitZ: number,
): FloorPlanSpec {
  const mk = (name: string, kind: string, a: number, c: number, z0: number, z1: number): RoomBlueprint => ({
    name, kind, minX: a, maxX: c, minZ: z0, maxZ: z1,
  });

  if (floor === 0) {
    const xL = -4.2;
    const xR = 4.2;
    const xNets = -1.6;
    const midS = (splitZ + hd) / 2;
    const midN = (-hd + splitZ) / 2;
    return {
      rooms: [
        mk('Cricket Museum', 'museum', xMin, xL, splitZ, hd),
        mk('Board Lobby', 'cricket_lobby', xL, xR, splitZ, hd),
        mk('Ticket & Merch', 'ticket_merch', xR, xMax, splitZ, hd),
        mk('Indoor Nets', 'indoor_nets', xMin, xNets, -hd, splitZ),
        mk('Physio & Gym', 'physio_gym', xNets, xR, -hd, splitZ),
        mk('Data Centre', 'data_centre', xR, xMax, -hd, splitZ),
      ],
      doors: [],
      partitions: [
        // Main east-west spine wall with doors to north wing rooms
        {
          x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
          doorOffsets: [
            { offset: (xMin + xNets) / 2 - (xMin + xMax) / 2, width: 1.5, label: 'Indoor Nets Door', roomA: 'Cricket Museum', roomB: 'Indoor Nets' },
            { offset: (xNets + xR) / 2 - (xMin + xMax) / 2, width: 1.25, label: 'Physio & Gym Door', roomA: 'Board Lobby', roomB: 'Physio & Gym' },
            { offset: (xR + xMax) / 2 - (xMin + xMax) / 2, width: 1.15, label: 'Data Centre Door', roomA: 'Ticket & Merch', roomB: 'Data Centre' },
          ],
        },
        // South wing: Museum <-> Lobby
        {
          x1: xL, z1: splitZ, x2: xL, z2: hd,
          doorOffsets: [{ offset: midS - (splitZ + hd) / 2 + 1.1, width: 1.4, label: 'Cricket Museum Door', roomA: 'Board Lobby', roomB: 'Cricket Museum' }],
        },
        // South wing: Lobby <-> Ticket & Merch
        {
          x1: xR, z1: splitZ, x2: xR, z2: hd,
          doorOffsets: [{ offset: 1.1, width: 1.35, label: 'Ticket & Merch Door', roomA: 'Board Lobby', roomB: 'Ticket & Merch' }],
        },
        // North wing dividers (accessible via spine wall + inner doors)
        {
          x1: xNets, z1: -hd, x2: xNets, z2: splitZ,
          doorOffsets: [{ offset: midN - (-hd + splitZ) / 2 + 1.2, width: 1.1, label: 'Gym Access Door', roomA: 'Indoor Nets', roomB: 'Physio & Gym' }],
        },
        { x1: xR, z1: -hd, x2: xR, z2: splitZ, doorOffsets: [] },
      ],
    };
  }

  // First Floor: Chairman's Office (with balcony), Board Room, Match Analysis, Umpires' Room, Accounts & Press
  const xW = -3.2;
  const xE = 3.2;
  const sMid = (splitZ + hd) / 2;
  return {
    rooms: [
      mk("Chairman's Office", 'chairman_office', xMin, xW, splitZ, hd),
      mk('Board Room', 'board_room', xW, xMax, splitZ, hd),
      mk('Match Analysis', 'analysis_room', xMin, xW, -hd, splitZ),
      mk("Umpires' Room", 'umpires_room', xW, xE, -hd, splitZ),
      mk('Accounts & Press', 'press_room', xE, xMax, -hd, splitZ),
    ],
    doors: [],
    partitions: [
      {
        x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
        doorOffsets: [
          { offset: (xMin + xW) / 2 - (xMin + xMax) / 2, width: 1.1, label: 'Analysis Room Door', roomA: "Chairman's Office", roomB: 'Match Analysis' },
          { offset: (xW + xE) / 2 - (xMin + xMax) / 2, width: 1.1, label: "Umpires' Room Door", roomA: 'Board Room', roomB: "Umpires' Room" },
          { offset: (xE + xMax) / 2 - (xMin + xMax) / 2, width: 1.1, label: 'Accounts & Press Door', roomA: 'Board Room', roomB: 'Accounts & Press' },
        ],
      },
      {
        x1: xW, z1: splitZ, x2: xW, z2: hd,
        doorOffsets: [{ offset: sMid - (splitZ + hd) / 2 + 1.0, width: 1.2, label: "Chairman's Office Door", roomA: 'Board Room', roomB: "Chairman's Office" }],
      },
      { x1: xW, z1: -hd, x2: xW, z2: splitZ, doorOffsets: [] },
      { x1: xE, z1: -hd, x2: xE, z2: splitZ, doorOffsets: [] },
    ],
  };
}
