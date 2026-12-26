// cricketRoles.ts — Names, roles, teams, and shift templates for the 25 south cricket-precinct citizens
import type { RoleTemplate } from './npcRoles';

export const CRICKET_FIRST_NAMES = [
  'Vihaan', 'Ishaan', 'Atharv', 'Reyansh', 'Dhruv', 'Shaan', 'Yash', 'Raghav',
  'Keshav', 'Anirudh', 'Devika', 'Nandini', 'Sanya', 'Bhavna', 'Pallavi', 'Megha',
  'Sandeep', 'Karthik', 'Nitin', 'Farhan', 'Zoya', 'Tanya', 'Madhav', 'Suhani', 'Ajay',
];

export const CRICKET_LAST_NAMES = [
  'Bhat', 'Menon', 'Choudhary', 'Rathore', 'Thakur', 'Pillai', 'Bansal', 'Saxena',
  'Shetty', 'Goyal', 'Tiwari', 'Sengupta', 'Reddy', 'Mishra',
];

export interface CricketRoleMeta extends RoleTemplate {
  team?: 'falcons' | 'titans';
  isStaff?: boolean;
}

// Exactly 25 citizens: 4 Falcons + 4 Titans + 8 cricket staff + 9 ordinary jobs
export const CRICKET_ROLE_POOL: CricketRoleMeta[] = [
  // Vij Falcons (4)
  { title: 'Falcons Batter (C)', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 380, team: 'falcons' },
  { title: 'Falcons Bowler', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 340, team: 'falcons' },
  { title: 'Falcons All-Rounder', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 360, team: 'falcons' },
  { title: 'Falcons Keeper', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 330, team: 'falcons' },
  // Vij Titans (4)
  { title: 'Titans Batter (C)', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 380, team: 'titans' },
  { title: 'Titans Bowler', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 340, team: 'titans' },
  { title: 'Titans All-Rounder', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 360, team: 'titans' },
  { title: 'Titans Keeper', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 20, payBias: 330, team: 'titans' },
  // Cricket Board & Stadium Staff (8)
  { title: 'Board Chairman', buildingId: 'cricket_hq', shiftStart: 9.5, shiftEnd: 18, payBias: 620, isStaff: true },
  { title: 'Umpire', buildingId: 'cricket_hq', shiftStart: 13, shiftEnd: 20.5, payBias: 280, isStaff: true },
  { title: 'Umpire', buildingId: 'cricket_hq', shiftStart: 13, shiftEnd: 20.5, payBias: 280, isStaff: true },
  { title: 'Head Coach', buildingId: 'cricket_hq', shiftStart: 10, shiftEnd: 19.5, payBias: 420, isStaff: true },
  { title: 'Team Physio', buildingId: 'cricket_hq', shiftStart: 10, shiftEnd: 19, payBias: 260, isStaff: true },
  { title: 'Match Analyst', buildingId: 'cricket_hq', shiftStart: 9.5, shiftEnd: 18.5, payBias: 320, isStaff: true },
  { title: 'Ground Staff', buildingId: 'cricket_hq', shiftStart: 7, shiftEnd: 16, payBias: 90, isStaff: true },
  { title: 'Ticket Staff', buildingId: 'cricket_hq', shiftStart: 11, shiftEnd: 20, payBias: 70, isStaff: true },
  // Ordinary citizens (9)
  { title: 'Shop Asst.', buildingId: 'vij_mart', shiftStart: 9, shiftEnd: 17.5, payBias: 20 },
  { title: 'Teacher', buildingId: 'school', shiftStart: 8, shiftEnd: 15, payBias: 70 },
  { title: 'Driver', buildingId: 'vmc_pwd', shiftStart: 7.5, shiftEnd: 16.5, payBias: 90 },
  { title: 'Clerk', buildingId: 'vmc_hq', shiftStart: 9, shiftEnd: 17, payBias: 110 },
  { title: 'Engineer', buildingId: 'vijtech', shiftStart: 9.5, shiftEnd: 18, payBias: 320 },
  { title: 'Nurse', buildingId: 'hospital', shiftStart: 7, shiftEnd: 15, payBias: 130 },
  { title: 'Food Vendor', buildingId: 'shop_bakery', shiftStart: 10, shiftEnd: 19, payBias: 40 },
  { title: 'Retired', buildingId: null, shiftStart: 0, shiftEnd: 0, payBias: 140 },
  { title: 'Student', buildingId: 'school', shiftStart: 8, shiftEnd: 14.5, payBias: -140 },
];
