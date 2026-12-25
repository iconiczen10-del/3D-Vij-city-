// furnitureCivic.ts — Seeded furniture blueprints for Vij Mart, Bank, School, Hospital, VMC, Offices, and GJ Electricity
import type { PlaceFn } from './furnitureHome';
import { furnishMunicipalRoom } from './furnitureVmc';
import type { RoomData } from './interiorTypes';
import type { Rng } from './rng';

export function furnishCivicRoom(category: string, rm: RoomData, rng: Rng, place: PlaceFn): void {
  const rw = rm.maxX - rm.minX;
  const rd = rm.maxZ - rm.minZ;
  const cx = (rm.minX + rm.maxX) / 2;
  const cz = (rm.minZ + rm.maxZ) / 2;
  const nm = rm.name.toLowerCase();

  if (category === 'shop') {
    if (nm.includes('storage')) {
      for (let x = rm.minX + 0.9; x < rm.maxX - 0.7; x += 2.1) {
        place(rm, 'storageRack', x, rm.minZ + 0.56, 1.7, 0.6, 0, true, 'Stock Rack');
      }
      place(rm, 'crateStack', rm.maxX - 0.95, rm.maxZ - 0.85, 1.1, 0.9, 0, true, 'Delivery Crates');
    } else if (nm.includes('counter')) {
      place(rm, 'checkoutCounter', cx, rm.minZ + 1.05, Math.min(2.6, rw * 0.65), 0.78, 0, true, 'Checkout Counter', undefined, { role: 'work', dx: 0, dz: -0.72, yaw: 0 });
      place(rm, 'filingCabinet', rm.maxX - 0.55, rm.minZ + 0.52, 0.6, 0.52, 0, true, 'Store Cabinet');
    } else {
      for (let x = rm.minX + 1.3; x <= rm.maxX - 1.3; x += 2.55) {
        place(rm, 'shopShelf', x, cz - 0.25, 1.9, 0.62, Math.PI / 2, true, 'Market Shelf', undefined, { role: 'shop', dx: 0.75, dz: 0, yaw: -Math.PI / 2 });
      }
      place(rm, 'checkoutCounter', rm.maxX - 1.8, rm.maxZ - 1.1, 2.2, 0.74, Math.PI, true, 'Checkout Desk', undefined, { role: 'work', dx: 0, dz: 0.72, yaw: Math.PI });
    }
    return;
  }

  if (category === 'bank') {
    if (nm.includes('vault')) {
      for (let x = rm.minX + 0.95; x < rm.maxX - 0.75; x += 1.65) {
        place(rm, 'vaultRack', x, rm.minZ + 0.52, 1.25, 0.56, 0, true, 'Deposit Box Vault');
      }
      place(rm, 'goldPallet', cx, cz + 0.45, 1.2, 0.9, 0, true, 'Bullion Reserve');
    } else if (nm.includes('counter')) {
      place(rm, 'bankCounter', cx, cz - 0.45, Math.min(3.4, rw * 0.72), 0.76, 0, true, 'Teller Counter', undefined, { role: 'work', dx: 0, dz: -0.72, yaw: 0 });
    } else if (nm.includes('manager')) {
      place(rm, 'execDesk', cx, rm.minZ + 1.15, 1.85, 0.85, 0, true, 'Manager Desk', undefined, { role: 'work', dx: 0, dz: -0.72, yaw: 0 });
      place(rm, 'bookcase', rm.maxX - 0.48, cz, 1.4, 0.42, -Math.PI / 2, true, 'Bookcase');
    } else if (nm.includes('records')) {
      for (let x = rm.minX + 0.8; x < rm.maxX - 0.6; x += 1.2) {
        place(rm, 'filingCabinet', x, rm.minZ + 0.52, 0.72, 0.55, 0, true, 'Archive Cabinet');
      }
    } else {
      place(rm, 'bankCounter', cx - 1.4, rm.minZ + 1.15, 2.8, 0.72, 0, true, 'Customer Desk', undefined, { role: 'work', dx: 0, dz: -0.72, yaw: 0 });
      place(rm, 'waitingBench', rm.maxX - 1.65, cz + 0.35, 1.8, 0.6, Math.PI, true, 'Waiting Bench', '#5c6670', { role: 'leisure', dx: 0, dz: 0.65, yaw: 0 });
      place(rm, 'plant', rm.minX + 0.55, rm.maxZ - 0.55, 0.45, 0.45, 0, false, 'Lobby Plant');
    }
    return;
  }

  if (category === 'school') {
    if (nm.includes('classroom')) {
      place(rm, 'chalkboard', cx, rm.minZ + 0.16, Math.min(3.4, rw * 0.55), 0.12, 0, false, 'Chalkboard');
      place(rm, 'officeDesk', cx, rm.minZ + 1.05, 1.45, 0.68, 0, true, 'Teacher Desk', undefined, { role: 'work', dx: 0, dz: -0.62, yaw: 0 });
      for (let z = rm.minZ + 2.3; z < rm.maxZ - 1.0; z += 1.45) {
        for (let x = rm.minX + 1.2; x < rm.maxX - 1.0; x += 1.65) {
          place(rm, 'studentDesk', x, z, 0.96, 0.62, 0, true, 'Student Desk', undefined, { role: 'work', dx: 0, dz: 0.56, yaw: Math.PI });
        }
      }
    } else if (nm.includes('office')) {
      place(rm, 'execDesk', cx, rm.minZ + 1.15, 1.65, 0.76, 0, true, 'Principal Desk', undefined, { role: 'work', dx: 0, dz: -0.68, yaw: 0 });
      place(rm, 'bookcase', rm.maxX - 0.48, cz, 1.45, 0.42, -Math.PI / 2, true, 'Library Shelf');
    } else {
      place(rm, 'waitingBench', rm.minX + 1.5, rm.maxZ - 0.65, 1.9, 0.56, Math.PI, true, 'Hall Bench', '#6c5a46');
      place(rm, 'plant', rm.maxX - 0.6, rm.minZ + 0.6, 0.45, 0.45, 0, false, 'Hall Plant');
    }
    return;
  }

  if (category === 'hospital') {
    if (nm.includes('ward')) {
      const cols = Math.max(1, Math.floor((rw - 1.0) / 2.6));
      for (let i = 0; i < cols; i++) {
        const bx = rm.minX + 1.4 + i * 2.55;
        place(rm, 'hospitalBed', bx, rm.minZ + 1.35, 1.1, 2.08, 0, true, 'Hospital Bed', '#cfd8dc', { role: 'sleep', dx: 0.85, dz: 0, yaw: -Math.PI / 2 });
        place(rm, 'ivStand', bx - 0.72, rm.minZ + 0.85, 0.34, 0.34, 0, false, 'IV Monitor Stand');
        if (i < cols - 1) place(rm, 'privacyScreen', bx + 1.25, rm.minZ + 1.35, 1.5, 0.14, Math.PI / 2, false, 'Privacy Screen');
      }
    } else if (nm.includes('doctor')) {
      place(rm, 'officeDesk', cx - 0.5, rm.minZ + 1.05, 1.45, 0.7, 0, true, 'Doctor Desk', undefined, { role: 'work', dx: 0, dz: -0.66, yaw: 0 });
      place(rm, 'hospitalBed', rm.maxX - 0.95, rm.maxZ - 1.35, 0.95, 1.85, -Math.PI / 2, true, 'Exam Table', '#d8e4e8');
      place(rm, 'filingCabinet', rm.minX + 0.52, rm.maxZ - 0.55, 0.72, 0.5, Math.PI, true, 'Medical Cabinet');
    } else {
      place(rm, 'receptionDesk', cx, rm.minZ + 1.25, Math.min(3.2, rw * 0.52), 0.78, 0, true, 'Reception Desk', undefined, { role: 'work', dx: 0, dz: -0.75, yaw: 0 });
      place(rm, 'waitingBench', rm.minX + 1.65, rm.maxZ - 0.85, 1.9, 0.58, Math.PI, true, 'Waiting Seating', '#4c707d');
      place(rm, 'plant', rm.maxX - 0.65, rm.maxZ - 0.65, 0.45, 0.45, 0, false, 'Plant');
    }
    return;
  }

  if (category === 'utility') {
    if (nm.includes('control') || nm.includes('monitoring')) {
      place(rm, 'controlConsole', rm.minX + 1.45, rm.maxZ - 0.65, 2.0, 0.72, Math.PI, true, 'Grid Control Console', undefined, { role: 'work', dx: 0, dz: 0.68, yaw: Math.PI });
      place(rm, 'officeDesk', rm.maxX - 1.15, rm.maxZ - 0.62, 1.35, 0.62, Math.PI, true, 'Operator Desk');
      place(rm, 'breakerRack', rm.maxX - 0.52, rm.minZ + 1.55, 0.9, 0.52, -Math.PI / 2, true, 'Control Panel');
    } else {
      for (let x = rm.minX + 0.95; x < rm.maxX - 0.7; x += 1.65) {
        place(rm, 'breakerRack', x, rm.minZ + 0.58, 1.25, 0.68, 0, true, 'Switchgear Cabinet');
      }
      if (rd > 3.2) place(rm, 'workbench', cx, rm.maxZ - 0.78, 1.7, 0.68, Math.PI, true, 'Maintenance Bench');
    }
    return;
  }

  if (category === 'municipal') {
    furnishMunicipalRoom(rm, place);
    return;
  }

  // Offices (vijtech, vij_capital) & Industrial (vij_industries)
  if (nm.includes('ceo')) {
    place(rm, 'execDesk', cx, rm.minZ + 1.25, 2.0, 0.9, 0, true, 'Executive Desk', undefined, { role: 'work', dx: 0, dz: -0.78, yaw: 0 });
    place(rm, 'sofa', rm.minX + 0.85, rm.maxZ - 1.1, 1.9, 0.82, Math.PI / 2, true, 'Lounge Sofa', rng.pick(['#46515c', '#5b524a']));
    place(rm, 'bookcase', rm.maxX - 0.48, cz, 1.4, 0.42, -Math.PI / 2, true, 'Bookcase');
  } else if (nm.includes('meeting')) {
    place(rm, 'conferenceTable', cx, cz, Math.min(2.9, rw * 0.62), 1.18, 0, true, 'Conference Table', undefined, { role: 'work', dx: 0, dz: -0.92, yaw: 0 });
    place(rm, 'chair', cx - 0.8, cz - 0.85, 0.44, 0.44, 0, false);
    place(rm, 'chair', cx + 0.8, cz - 0.85, 0.44, 0.44, 0, false);
  } else if (category === 'industrial') {
    for (let x = rm.minX + 1.35; x < rm.maxX - 1.1; x += 2.3) {
      place(rm, 'workbench', x, rm.minZ + 0.95, 1.8, 0.78, 0, true, 'Industrial Workbench', undefined, { role: 'work', dx: 0, dz: 0.75, yaw: Math.PI });
    }
    place(rm, 'storageRack', rm.maxX - 1.0, rm.maxZ - 0.68, 1.7, 0.6, Math.PI, true, 'Parts Rack');
  } else {
    for (let x = rm.minX + 1.25; x < rm.maxX - 1.0; x += 2.15) {
      place(rm, 'officeDesk', x, rm.minZ + 1.15, 1.5, 0.72, 0, true, 'Workstation', undefined, { role: 'work', dx: 0, dz: 0.68, yaw: Math.PI });
      if (rd > 4.2) place(rm, 'officeDesk', x, rm.maxZ - 1.15, 1.5, 0.72, Math.PI, true, 'Workstation');
    }
    place(rm, 'plant', rm.maxX - 0.55, rm.maxZ - 0.55, 0.45, 0.45, 0, false, 'Office Plant');
  }
}
