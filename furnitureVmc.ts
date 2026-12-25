// furnitureVmc.ts — Municipal room furnishing blueprints for Vij Municipal Corp. HQ and Public Works Dept.
import type { PlaceFn } from './furnitureHome';
import type { RoomData } from './interiorTypes';

export function furnishMunicipalRoom(rm: RoomData, place: PlaceFn): void {
  const rw = rm.maxX - rm.minX;
  const cx = (rm.minX + rm.maxX) / 2;
  const cz = (rm.minZ + rm.maxZ) / 2;
  const nm = rm.name.toLowerCase();

  if (nm.includes('reception')) {
    place(rm, 'receptionDesk', cx, rm.minZ + 1.2, Math.min(3.0, rw * 0.48), 0.78, 0, true, 'VMC Reception', undefined, { role: 'work', dx: 0, dz: -0.72, yaw: 0 });
    place(rm, 'waitingBench', rm.minX + 1.75, rm.maxZ - 0.9, 1.9, 0.58, Math.PI, true, 'Waiting Bench', '#3e626e', { role: 'leisure', dx: 0, dz: 0.65, yaw: 0 });
    place(rm, 'plant', rm.maxX - 0.6, rm.maxZ - 0.6, 0.45, 0.45, 0, false, 'Lobby Plant');
  } else if (nm.includes('service counter')) {
    place(rm, 'bankCounter', cx, rm.minZ + 1.15, Math.min(3.2, rw * 0.68), 0.74, 0, true, 'Public Service Counter', undefined, { role: 'work', dx: 0, dz: -0.72, yaw: 0 });
    place(rm, 'waitingBench', cx, rm.maxZ - 0.78, 1.85, 0.56, Math.PI, true, 'Service Queue Bench', '#3e626e');
  } else if (nm.includes('council')) {
    place(rm, 'conferenceTable', cx, cz, Math.min(3.2, rw * 0.58), 1.22, 0, true, 'Council Table', undefined, { role: 'work', dx: 0, dz: -0.95, yaw: 0 });
    place(rm, 'chair', cx - 0.9, cz - 0.9, 0.44, 0.44, 0, false);
    place(rm, 'chair', cx + 0.9, cz - 0.9, 0.44, 0.44, 0, false);
  } else if (nm.includes('commissioner')) {
    place(rm, 'execDesk', cx, rm.minZ + 1.2, 1.95, 0.86, 0, true, 'Commissioner Desk', undefined, { role: 'work', dx: 0, dz: -0.75, yaw: 0 });
    place(rm, 'sofa', rm.minX + 0.85, rm.maxZ - 1.05, 1.85, 0.78, Math.PI / 2, true, 'Guest Sofa', '#3b525c');
    place(rm, 'bookcase', rm.maxX - 0.48, cz, 1.4, 0.42, -Math.PI / 2, true, 'Civic Records');
  } else if (nm.includes('records') || nm.includes('permit')) {
    for (let x = rm.minX + 0.85; x < rm.maxX - 0.65; x += 1.25) {
      place(rm, 'filingCabinet', x, rm.minZ + 0.54, 0.74, 0.55, 0, true, 'Permit Archive');
    }
    place(rm, 'officeDesk', cx, rm.maxZ - 0.95, 1.45, 0.66, Math.PI, true, 'Records Desk', undefined, { role: 'work', dx: 0, dz: 0.64, yaw: Math.PI });
  } else if (nm.includes('equipment')) {
    for (let x = rm.minX + 1.4; x < rm.maxX - 1.2; x += 2.6) {
      place(rm, 'workbench', x, rm.minZ + 0.95, 1.85, 0.78, 0, true, 'PWD Workbench', undefined, { role: 'work', dx: 0, dz: 0.74, yaw: Math.PI });
    }
    place(rm, 'storageRack', rm.maxX - 1.05, rm.maxZ - 0.72, 1.7, 0.6, Math.PI, true, 'Tool Rack');
  } else if (nm.includes('waste')) {
    place(rm, 'storageRack', rm.minX + 1.05, rm.minZ + 0.58, 1.6, 0.58, 0, true, 'Sanitation Gear');
    place(rm, 'officeDesk', rm.maxX - 1.15, rm.minZ + 1.0, 1.4, 0.66, 0, true, 'Dispatch Desk', undefined, { role: 'work', dx: 0, dz: -0.64, yaw: 0 });
    place(rm, 'waitingBench', cx, rm.maxZ - 0.78, 1.75, 0.56, Math.PI, true, 'Crew Bench', '#5c584e');
  } else {
    for (let x = rm.minX + 1.3; x < rm.maxX - 1.0; x += 2.2) {
      place(rm, 'officeDesk', x, rm.minZ + 1.1, 1.5, 0.7, 0, true, 'Municipal Desk', undefined, { role: 'work', dx: 0, dz: 0.66, yaw: Math.PI });
    }
    place(rm, 'filingCabinet', rm.maxX - 0.55, rm.maxZ - 0.58, 0.72, 0.52, Math.PI, true, 'File Cabinet');
  }
}
