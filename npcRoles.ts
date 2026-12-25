// npcRoles.ts — Citizen name tables, personality pool, appearance palettes, and job shift templates
import type { NpcPersonality } from './npcTypes';

export const FIRST_NAMES = [
  'Aarav', 'Maya', 'Rohan', 'Priya', 'Liam', 'Ananya', 'Noah', 'Diya', 'Vikram', 'Sofia',
  'Arjun', 'Elena', 'Kabir', 'Neha', 'Owen', 'Meera', 'Dev', 'Chloe', 'Nikhil', 'Tara',
  'Samir', 'Iris', 'Kiran', 'Leah', 'Rishi', 'Zoe', 'Suresh', 'Hana', 'Tariq', 'Nora',
];

export const LAST_NAMES = [
  'Patel', 'Mehta', 'Sharma', 'Nair', 'Desai', 'Joshi', 'Kulkarni', 'Rao',
  'Verma', 'Iyer', 'Gupta', 'Kapoor', 'Malik', 'Sen',
];

export const PERSONALITIES: NpcPersonality[] = [
  'sociable', 'hardworking', 'calm', 'curious', 'frugal', 'cheerful', 'reserved', 'energetic',
];

export const SKIN_TONES = ['#f0c8a8', '#dfa982', '#c88c64', '#9c6848', '#f5d7bd', '#b97e57'];
export const HAIR_COLORS = ['#1e1a18', '#3c2a1e', '#5a3d28', '#2c221d', '#6f4e32', '#4c4946'];
export const SHIRT_COLORS = [
  '#3e6b89', '#a94f3d', '#4f7a54', '#c9933b', '#6d5b8a', '#2f6e6e',
  '#8c4a62', '#526575', '#b8683c', '#5b7042', '#7e5c45', '#d0cbc0',
];
export const PANTS_COLORS = ['#2c353d', '#3e4247', '#4b4036', '#2e3a4c', '#524b42', '#374239'];

export interface RoleTemplate {
  title: string;
  buildingId: string | null;
  shiftStart: number;
  shiftEnd: number;
  payBias: number;
}

export const ROLE_POOL: RoleTemplate[] = [
  { title: 'Shopkeeper', buildingId: 'vij_mart', shiftStart: 8, shiftEnd: 17, payBias: 0 },
  { title: 'Cashier', buildingId: 'vij_mart', shiftStart: 10, shiftEnd: 19, payBias: -40 },
  { title: 'Stocker', buildingId: 'vij_mart', shiftStart: 7, shiftEnd: 15, payBias: -60 },
  { title: 'Bank Teller', buildingId: 'vij_bank', shiftStart: 9, shiftEnd: 17, payBias: 120 },
  { title: 'Loan Officer', buildingId: 'vij_bank', shiftStart: 9, shiftEnd: 17, payBias: 240 },
  { title: 'Branch Manager', buildingId: 'vij_bank', shiftStart: 8.5, shiftEnd: 17.5, payBias: 420 },
  { title: 'Teacher', buildingId: 'school', shiftStart: 8, shiftEnd: 15, payBias: 60 },
  { title: 'Principal', buildingId: 'school', shiftStart: 7.5, shiftEnd: 16, payBias: 280 },
  { title: 'Nurse', buildingId: 'hospital', shiftStart: 7, shiftEnd: 15, payBias: 110 },
  { title: 'Doctor', buildingId: 'hospital', shiftStart: 9, shiftEnd: 18, payBias: 480 },
  { title: 'Surgeon', buildingId: 'hospital', shiftStart: 10, shiftEnd: 19, payBias: 620 },
  { title: 'Software Eng.', buildingId: 'vijtech', shiftStart: 9, shiftEnd: 17.5, payBias: 380 },
  { title: 'UI Designer', buildingId: 'vijtech', shiftStart: 9.5, shiftEnd: 18, payBias: 260 },
  { title: 'Product Lead', buildingId: 'vijtech', shiftStart: 9, shiftEnd: 18, payBias: 450 },
  { title: 'Analyst', buildingId: 'vij_capital', shiftStart: 8.5, shiftEnd: 17, payBias: 340 },
  { title: 'Accountant', buildingId: 'vij_capital', shiftStart: 9, shiftEnd: 17.5, payBias: 250 },
  { title: 'Director', buildingId: 'vij_capital', shiftStart: 9, shiftEnd: 18, payBias: 680 },
  { title: 'Machinist', buildingId: 'vij_industries', shiftStart: 7, shiftEnd: 15.5, payBias: 80 },
  { title: 'Foreman', buildingId: 'vij_industries', shiftStart: 6.5, shiftEnd: 15, payBias: 220 },
  { title: 'Plant Tech', buildingId: 'vij_industries', shiftStart: 8, shiftEnd: 16.5, payBias: 140 },
  { title: 'Grid Operator', buildingId: 'gj_electricity', shiftStart: 6, shiftEnd: 14, payBias: 210 },
  { title: 'Power Engineer', buildingId: 'gj_electricity', shiftStart: 8, shiftEnd: 16.5, payBias: 360 },
  { title: 'Safety Officer', buildingId: 'gj_electricity', shiftStart: 9, shiftEnd: 17, payBias: 190 },
];

export const EXPANSION_FIRST_NAMES = [
  'Aditya', 'Kavya', 'Harsh', 'Sneha', 'Manav', 'Pooja', 'Siddharth', 'Riya', 'Kunal', 'Nisha',
  'Varun', 'Asha', 'Deepak', 'Tanvi', 'Gaurav', 'Shreya', 'Pranav', 'Divya', 'Rajesh', 'Simran',
];

export const EXPANSION_ROLE_POOL: RoleTemplate[] = [
  { title: 'Commissioner', buildingId: 'vmc_hq', shiftStart: 9, shiftEnd: 17.5, payBias: 560 },
  { title: 'Municipal Officer', buildingId: 'vmc_hq', shiftStart: 8.5, shiftEnd: 17, payBias: 240 },
  { title: 'Admin Clerk', buildingId: 'vmc_hq', shiftStart: 9, shiftEnd: 17, payBias: 80 },
  { title: 'Records Officer', buildingId: 'vmc_hq', shiftStart: 9, shiftEnd: 17, payBias: 150 },
  { title: 'Permit Inspector', buildingId: 'vmc_hq', shiftStart: 8.5, shiftEnd: 16.5, payBias: 190 },
  { title: 'Civil Engineer', buildingId: 'vmc_pwd', shiftStart: 8, shiftEnd: 16.5, payBias: 310 },
  { title: 'Road Engineer', buildingId: 'vmc_pwd', shiftStart: 7.5, shiftEnd: 16, payBias: 280 },
  { title: 'Maint. Worker', buildingId: 'vmc_pwd', shiftStart: 7, shiftEnd: 15.5, payBias: 60 },
  { title: 'Maint. Worker', buildingId: 'vmc_pwd', shiftStart: 7.5, shiftEnd: 16, payBias: 60 },
  { title: 'Maint. Worker', buildingId: 'vmc_pwd', shiftStart: 8, shiftEnd: 16.5, payBias: 60 },
  { title: 'Sanitation Worker', buildingId: 'vmc_pwd', shiftStart: 6.5, shiftEnd: 14.5, payBias: 40 },
  { title: 'Sanitation Worker', buildingId: 'vmc_pwd', shiftStart: 7, shiftEnd: 15, payBias: 40 },
  { title: 'Sanitation Worker', buildingId: 'vmc_pwd', shiftStart: 8, shiftEnd: 16, payBias: 40 },
  { title: 'Baker', buildingId: 'shop_bakery', shiftStart: 6.5, shiftEnd: 15, payBias: 70 },
  { title: 'Hardware Clerk', buildingId: 'shop_hardware', shiftStart: 8.5, shiftEnd: 17.5, payBias: 90 },
  { title: 'Pharmacist', buildingId: 'shop_pharmacy', shiftStart: 9, shiftEnd: 18, payBias: 260 },
  { title: 'Market Vendor', buildingId: 'shop_bakery', shiftStart: 8, shiftEnd: 17, payBias: 40 },
  { title: 'Market Vendor', buildingId: 'shop_hardware', shiftStart: 8.5, shiftEnd: 17.5, payBias: 40 },
  { title: 'Market Vendor', buildingId: 'shop_pharmacy', shiftStart: 9, shiftEnd: 18, payBias: 40 },
  { title: 'Park Keeper', buildingId: 'vmc_pwd', shiftStart: 7, shiftEnd: 15.5, payBias: 50 },
];
