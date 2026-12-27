// cricketRoles.ts — Names, roles, teams, and shift templates for the 16 cricket citizens + 9 students (25 south enclave total)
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

// Exactly 16 cricket roles (npc_51..npc_66) + 9 students (npc_67..npc_75) = 25 south enclave citizens, 0 retired
export const CRICKET_ROLE_POOL: CricketRoleMeta[] = [
  // Vij Falcons (4)
  { title: 'Falcons Batter (C)', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 380, team: 'falcons' },
  { title: 'Falcons Bowler', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 340, team: 'falcons' },
  { title: 'Falcons All-Rounder', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 360, team: 'falcons' },
  { title: 'Falcons Keeper', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 330, team: 'falcons' },
  // Vij Titans (4)
  { title: 'Titans Batter (C)', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 380, team: 'titans' },
  { title: 'Titans Bowler', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 340, team: 'titans' },
  { title: 'Titans All-Rounder', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 360, team: 'titans' },
  { title: 'Titans Keeper', buildingId: 'cricket_hq', shiftStart: 14, shiftEnd: 23, payBias: 330, team: 'titans' },
  // Cricket Board & Stadium Staff (8)
  { title: 'Board Chairman', buildingId: 'cricket_hq', shiftStart: 9.5, shiftEnd: 18, payBias: 620, isStaff: true },
  { title: 'Umpire', buildingId: 'cricket_hq', shiftStart: 13.5, shiftEnd: 23, payBias: 280, isStaff: true },
  { title: 'Umpire', buildingId: 'cricket_hq', shiftStart: 13.5, shiftEnd: 23, payBias: 280, isStaff: true },
  { title: 'Head Coach', buildingId: 'cricket_hq', shiftStart: 10, shiftEnd: 23, payBias: 420, isStaff: true },
  { title: 'Team Physio', buildingId: 'cricket_hq', shiftStart: 10, shiftEnd: 23, payBias: 260, isStaff: true },
  { title: 'Match Analyst', buildingId: 'cricket_hq', shiftStart: 9.5, shiftEnd: 23, payBias: 320, isStaff: true },
  { title: 'Ground Staff', buildingId: 'cricket_hq', shiftStart: 7, shiftEnd: 23, payBias: 90, isStaff: true },
  { title: 'Ticket Staff', buildingId: 'cricket_hq', shiftStart: 11, shiftEnd: 23, payBias: 70, isStaff: true },
  // 9 Students (zero retired across the whole city)
  ...Array.from({ length: 9 }, () => ({
    title: 'Student', buildingId: 'school', shiftStart: 8, shiftEnd: 14.5, payBias: -140,
  })),
];
