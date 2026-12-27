// playerDriving.ts — SimGod vehicle enter/exit, joystick driving physics, headlights toggle, and procedural Web Audio horn
import { clampToCityBounds } from './cityPerimeter';
import { resolveCollision } from './collision';
import type { PlayerState } from './playerController';
import { VEHICLE_CATALOG } from './transportEconomy';
import type { FleetVehicle, TransportFleetState } from './transportFleet';
import type { TownPlan } from './types';

export interface ActiveDriveHud {
  vehicleId: string;
  label: string;
  speedKmh: number;
  fuelPct: number;
  headlightsOn: boolean;
}

let activeVehId: string | null = null;
let lastHornAt = 0;

export function getDrivenVehicle(fleet: TransportFleetState | null): FleetVehicle | null {
  if (!fleet || !activeVehId) return null;
  return fleet.vehicles.find((v) => v.id === activeVehId) ?? null;
}

export function enterNearestVehicle(player: PlayerState, fleet: TransportFleetState, maxDist = 5.5): FleetVehicle | null {
  let best: FleetVehicle | null = null; let bestD = maxDist;
  for (const v of fleet.vehicles) {
    const d = Math.hypot(v.x - player.x, v.z - player.z);
    if (d <= bestD) { bestD = d; best = v; }
  }
  if (!best) return null;
  if (activeVehId) exitDrivenVehicle(player, fleet);
  activeVehId = best.id;
  best.drivenByPlayer = true;
  best.speed = 0;
  player.x = best.x; player.z = best.z; player.yaw = best.yaw + Math.PI;
  return best;
}

export function exitDrivenVehicle(player: PlayerState, fleet: TransportFleetState): boolean {
  const v = getDrivenVehicle(fleet);
  if (!v) { activeVehId = null; return false; }
  v.drivenByPlayer = false; v.speed = 0;
  const sideX = Math.cos(v.yaw) * 2.1;
  const sideZ = -Math.sin(v.yaw) * 2.1;
  const out = clampToCityBounds(v.x + sideX, v.z + sideZ, 1.0);
  player.x = out.x; player.z = out.z; player.y = 0; player.floor = 0;
  activeVehId = null;
  return true;
}

export function stepDrivenVehicle(player: PlayerState, fleet: TransportFleetState, plan: TownPlan, dt: number): void {
  const v = getDrivenVehicle(fleet);
  if (!v) return;
  let steer = player.joyX;
  let throttle = -player.joyY;
  if (player.keys.has('KeyW') || player.keys.has('ArrowUp')) throttle = 1;
  if (player.keys.has('KeyS') || player.keys.has('ArrowDown')) throttle = -0.6;
  if (player.keys.has('KeyA') || player.keys.has('ArrowLeft')) steer = -1;
  if (player.keys.has('KeyD') || player.keys.has('ArrowRight')) steer = 1;

  const spec = VEHICLE_CATALOG[v.kind];
  const hasFuel = v.maxFuel <= 0 || v.fuel > 0.05;
  const targetSpd = hasFuel ? throttle * spec.maxSpeed : 0;
  v.speed += (targetSpd - v.speed) * Math.min(1, dt * 4.5);
  if (Math.abs(v.speed) < 0.05 && Math.abs(throttle) < 0.05) v.speed = 0;

  if (Math.abs(v.speed) > 0.15) {
    v.yaw -= steer * (v.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(v.speed) / 4.5) * dt * 2.1;
  }
  const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
  const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
  const res = resolveCollision(plan, nx, nz, v.kind === 'bus' ? 1.55 : v.kind === 'cycle' ? 0.5 : 1.05, 0);
  const clamped = clampToCityBounds(res.x, res.z, 1.4);
  const moved = Math.hypot(clamped.x - v.x, clamped.z - v.z);
  v.x = clamped.x; v.z = clamped.z;
  if (v.maxFuel > 0 && moved > 0) v.fuel = Math.max(0, v.fuel - moved * spec.burnPerMeter);

  player.x = v.x; player.z = v.z; player.y = 0.55; player.floor = 0;
  player.yaw = v.yaw + Math.PI;
}

export function toggleDrivenHeadlights(fleet: TransportFleetState): boolean {
  const v = getDrivenVehicle(fleet);
  if (!v) return false;
  v.headlightsOn = !v.headlightsOn;
  return v.headlightsOn;
}

export function playVehicleHorn(kind: FleetVehicle['kind']): void {
  const now = performance.now();
  if (now - lastHornAt < 260) return;
  lastHornAt = now;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc1 = ctx.createOscillator(); const osc2 = ctx.createOscillator(); const gain = ctx.createGain();
    const base = kind === 'bus' ? 220 : kind === 'auto' ? 490 : kind === 'cycle' ? 880 : 390;
    osc1.type = kind === 'cycle' ? 'sine' : 'sawtooth'; osc2.type = 'triangle';
    osc1.frequency.value = base; osc2.frequency.value = base * (kind === 'cycle' ? 1.5 : 1.25);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (kind === 'cycle' ? 0.22 : 0.34));
    osc1.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
    osc1.start(); osc2.start(); osc1.stop(ctx.currentTime + 0.36); osc2.stop(ctx.currentTime + 0.36);
  } catch {
    // Audio unavailable in headless environment
  }
}

export function getDriveHudSnapshot(fleet: TransportFleetState | null): ActiveDriveHud | null {
  const v = getDrivenVehicle(fleet);
  if (!v) return null;
  return {
    vehicleId: v.id,
    label: VEHICLE_CATALOG[v.kind].label,
    speedKmh: Math.round(Math.abs(v.speed) * 3.6),
    fuelPct: v.maxFuel > 0 ? Math.round((v.fuel / v.maxFuel) * 100) : 100,
    headlightsOn: v.headlightsOn,
  };
}
