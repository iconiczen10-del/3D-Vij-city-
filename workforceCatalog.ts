// workforceCatalog.ts — Exact 50-job + 25-student workforce blueprint (zero retired) with hierarchy ranks
import type { NpcAgent } from './npcTypes';

export interface JobSpec {
  title: string;
  buildingId: string;
  shiftStart: number;
  shiftEnd: number;
  payBias: number;
  rank: number; // 0 = entry, 1 = mid, 2 = boss/executive
  group: string;
  doublesAsFoodStall?: boolean;
}

// Exactly 34 non-cricket jobs (plus 16 cricket roles in cricketRoles.ts = 50 jobs total)
export const TOWN_JOBS_34: JobSpec[] = [
  // Vij Mart (3)
  { title: 'Vij Mart CEO', buildingId: 'vij_mart', shiftStart: 9, shiftEnd: 17.5, payBias: 540, rank: 2, group: 'vij_mart' },
  { title: 'Mart Manager', buildingId: 'vij_mart', shiftStart: 8.5, shiftEnd: 17.5, payBias: 240, rank: 1, group: 'vij_mart' },
  { title: 'Mart Cashier', buildingId: 'vij_mart', shiftStart: 8, shiftEnd: 17, payBias: 40, rank: 0, group: 'vij_mart' },
  // Vijtech (2)
  { title: 'Vijtech CEO', buildingId: 'vijtech', shiftStart: 9.5, shiftEnd: 18, payBias: 620, rank: 2, group: 'vijtech' },
  { title: 'Software Engineer', buildingId: 'vijtech', shiftStart: 9, shiftEnd: 17.5, payBias: 360, rank: 0, group: 'vijtech' },
  // Vij Capital (2)
  { title: 'Vij Capital CEO', buildingId: 'vij_capital', shiftStart: 9, shiftEnd: 18, payBias: 680, rank: 2, group: 'vij_capital' },
  { title: 'Accountant', buildingId: 'vij_capital', shiftStart: 9, shiftEnd: 17.5, payBias: 290, rank: 0, group: 'vij_capital' },
  // Vij Bank (2)
  { title: 'Bank Manager', buildingId: 'vij_bank', shiftStart: 8.5, shiftEnd: 17.5, payBias: 440, rank: 2, group: 'vij_bank' },
  { title: 'Bank Teller', buildingId: 'vij_bank', shiftStart: 9, shiftEnd: 17, payBias: 150, rank: 0, group: 'vij_bank' },
  // Vij Industries (2)
  { title: 'Industries CEO', buildingId: 'vij_industries', shiftStart: 8, shiftEnd: 17, payBias: 580, rank: 2, group: 'vij_industries' },
  { title: 'Plant Technician', buildingId: 'vij_industries', shiftStart: 7, shiftEnd: 15.5, payBias: 160, rank: 0, group: 'vij_industries' },
  // GJ Electricity (2)
  { title: 'Electricity CEO', buildingId: 'gj_electricity', shiftStart: 8.5, shiftEnd: 17, payBias: 560, rank: 2, group: 'gj_electricity' },
  { title: 'Power Engineer', buildingId: 'gj_electricity', shiftStart: 7.5, shiftEnd: 16.5, payBias: 340, rank: 0, group: 'gj_electricity' },
  // School (3)
  { title: 'Principal', buildingId: 'school', shiftStart: 7.5, shiftEnd: 16, payBias: 340, rank: 2, group: 'school' },
  { title: 'Teacher', buildingId: 'school', shiftStart: 8, shiftEnd: 15, payBias: 110, rank: 0, group: 'school' },
  { title: 'Teacher', buildingId: 'school', shiftStart: 8, shiftEnd: 15, payBias: 110, rank: 0, group: 'school' },
  // Hospital (3)
  { title: 'Chief Doctor', buildingId: 'hospital', shiftStart: 8.5, shiftEnd: 17.5, payBias: 640, rank: 2, group: 'hospital' },
  { title: 'Doctor', buildingId: 'hospital', shiftStart: 9, shiftEnd: 18, payBias: 440, rank: 1, group: 'hospital' },
  { title: 'Nurse', buildingId: 'hospital', shiftStart: 7, shiftEnd: 15.5, payBias: 140, rank: 0, group: 'hospital' },
  // VMC (2)
  { title: 'Commissioner', buildingId: 'vmc_hq', shiftStart: 9, shiftEnd: 17.5, payBias: 580, rank: 2, group: 'vmc_hq' },
  { title: 'Municipal Officer', buildingId: 'vmc_hq', shiftStart: 8.5, shiftEnd: 17, payBias: 240, rank: 0, group: 'vmc_hq' },
  // Public Works (3)
  { title: 'Civil Engineer', buildingId: 'vmc_pwd', shiftStart: 8, shiftEnd: 16.5, payBias: 320, rank: 2, group: 'vmc_pwd' },
  { title: 'Maint. Worker', buildingId: 'vmc_pwd', shiftStart: 7, shiftEnd: 15.5, payBias: 90, rank: 0, group: 'vmc_pwd' },
  { title: 'Sanitation Worker', buildingId: 'vmc_pwd', shiftStart: 6.5, shiftEnd: 14.5, payBias: 70, rank: 0, group: 'vmc_pwd' },
  // Shops (3) — Bakery owner also runs the stadium food stall on match days
  { title: 'Bakery Owner', buildingId: 'shop_bakery', shiftStart: 6.5, shiftEnd: 15, payBias: 220, rank: 2, group: 'shop_bakery', doublesAsFoodStall: true },
  { title: 'Hardware Owner', buildingId: 'shop_hardware', shiftStart: 8.5, shiftEnd: 17.5, payBias: 240, rank: 2, group: 'shop_hardware' },
  { title: 'Pharmacy Owner', buildingId: 'shop_pharmacy', shiftStart: 9, shiftEnd: 18, payBias: 320, rank: 2, group: 'shop_pharmacy' },
  // Transport (7)
  { title: 'Vij Motors Owner', buildingId: 'vij_motors', shiftStart: 9, shiftEnd: 18.5, payBias: 420, rank: 2, group: 'transport' },
  { title: 'Mechanic', buildingId: 'vij_motors', shiftStart: 8.5, shiftEnd: 17.5, payBias: 180, rank: 0, group: 'transport' },
  { title: 'Fuel Attendant', buildingId: 'fuel_station', shiftStart: 7, shiftEnd: 19, payBias: 110, rank: 0, group: 'transport' },
  { title: 'Bus Driver', buildingId: 'vij_motors', shiftStart: 6.5, shiftEnd: 16, payBias: 170, rank: 0, group: 'transport' },
  { title: 'Bus Driver', buildingId: 'vij_motors', shiftStart: 12, shiftEnd: 21.5, payBias: 170, rank: 0, group: 'transport' },
  { title: 'Rickshaw Driver', buildingId: 'vij_motors', shiftStart: 7.5, shiftEnd: 18, payBias: 130, rank: 0, group: 'transport' },
  { title: 'Rickshaw Driver', buildingId: 'vij_motors', shiftStart: 11, shiftEnd: 21.5, payBias: 130, rank: 0, group: 'transport' },
];

export const STUDENT_ROLE = { title: 'Student', buildingId: 'school', shiftStart: 8, shiftEnd: 14.5, payBias: -140 };

export interface WorkforceAudit {
  total: number;
  jobs: number;
  students: number;
  retired: number;
  ok: boolean;
}

export function auditWorkforceCounts(npcs: NpcAgent[]): WorkforceAudit {
  let students = 0; let retired = 0; let jobs = 0;
  for (const n of npcs) {
    if (n.occupation === 'Student') students++;
    else if (n.occupation === 'Retired') retired++;
    else jobs++;
  }
  return {
    total: npcs.length,
    jobs,
    students,
    retired,
    ok: npcs.length === 75 && jobs === 50 && students === 25 && retired === 0,
  };
}
