// cricketInteractables.ts — Wires interactive stories/actions for stadium booths, kit gear, Board HQ rooms, and per-frame updates
import { CRICKET_HQ_SPEC, STADIUM_CENTER } from './cricketConfig';
import type { CricketInteractable, StadiumRuntime } from './cricketTypes';
import type { QualityLevel } from './types';

function hqWorld(lx: number, lz: number): { x: number; z: number } {
  // cricket_hq faces W (rotY = +PI/2)
  const cos = Math.cos(Math.PI / 2);
  const sin = Math.sin(Math.PI / 2);
  return { x: CRICKET_HQ_SPEC.x + lx * cos + lz * sin, z: CRICKET_HQ_SPEC.z - lx * sin + lz * cos };
}

export function registerCricketHqInteractables(rt: StadiumRuntime, onBuyTicket?: () => string): void {
  // Wire interactive actions onto existing stadium rooms/doors
  for (const it of rt.interactables) {
    if (it.onUse) continue;
    const doorRec = rt.doors.find((d) => d.id === `${it.id}_door` || d.id === it.id);
    it.onUse = () => {
      if (it.kind === 'ticket_counter') {
        return onBuyTicket ? onBuyTicket() : 'Ticket Booth: Match tickets go on sale on Wed & Sat (3:00 PM gate open).';
      }
      if (doorRec) doorRec.isOpen = !doorRec.isOpen;
      if (it.kind === 'food_stall') return 'Food Stall: Chai, cold drinks, and snacks open during fixtures.';
      if (it.kind === 'scoreboard_switch') {
        rt.scoreboardState.status = rt.scoreboardState.status.includes('TEST') ? 'READY • EMPTY STANDS' : 'LAMP TEST OK';
        rt.refreshScoreboard();
        return 'Scoreboard console checked — display refreshed.';
      }
      if (it.kind === 'locker') return `${it.label}: Opened locker. Kit bag holds bat, ball, pads, gloves, and helmet.`;
      return it.story;
    };
  }

  // Board HQ interior interactables (trophies, jerseys, bowling machine, Supercomputer)
  const lobby = hqWorld(0, 2.2);
  const trophy = hqWorld(-2.4, 0.8);
  const jersey = hqWorld(2.4, 0.8);
  const nets = hqWorld(-6.2, -5.8);
  const superComp = hqWorld(6.5, -2.5);
  const items: CricketInteractable[] = [
    {
      id: 'hq_trophy_cabinet', kind: 'trophy', label: 'Board Trophy Cabinet',
      story: 'Empty — trophies are awarded only after real league seasons finish.',
      x: trophy.x, y: 1.2, z: trophy.z, radius: 2.8, floor: 0, buildingId: 'cricket_hq',
    },
    {
      id: 'hq_jersey_display', kind: 'jersey', label: 'Team Jerseys Display',
      story: 'Vij Falcons (royal blue) & Vij Titans (crimson) inaugural 4-a-side match jerseys.',
      x: jersey.x, y: 1.2, z: jersey.z, radius: 2.8, floor: 0, buildingId: 'cricket_hq',
    },
    {
      id: 'hq_fixtures_screen', kind: 'fixtures_screen', label: 'Fixtures Screen',
      story: 'Rotating T3 / T5 / T8 / T10 league fixtures — Wednesdays & Saturdays at 5:00 PM.',
      x: lobby.x, y: 1.4, z: lobby.z, radius: 3.0, floor: 0, buildingId: 'cricket_hq',
    },
    {
      id: 'hq_indoor_bowling_machine', kind: 'bowling_machine', label: 'Indoor Bowling Machine',
      story: 'Indoor net training machine with adjustable line, length, and swing drills.',
      x: nets.x, y: 1.0, z: nets.z, radius: 3.0, floor: 0, buildingId: 'cricket_hq',
      onUse: () => 'Indoor bowling machine spun up — face a crisp seam drill inside the net!',
    },
    {
      id: 'hq_supercomputer', kind: 'supercomputer', label: 'Vij Supercomputer Terminal',
      story: 'Local cricket archive. Powered by GJ Electricity; records stay safe during outages.',
      x: superComp.x, y: 1.2, z: superComp.z, radius: 3.2, floor: 0, buildingId: 'cricket_hq',
      onUse: () => rt.scoreboardState.online
        ? 'Vij Supercomputer ONLINE — 0 matches archived yet. Ready for first fixture.'
        : 'Vij Supercomputer OFFLINE (GJ Electricity lost). Saved records remain intact.',
    },
  ];
  rt.interactables.push(...items);
}

export function findNearestCricketInteractable(
  rt: StadiumRuntime | null,
  px: number,
  pz: number,
  floor: number,
  buildingId: string | null,
  maxDist = 2.8,
): CricketInteractable | null {
  if (!rt) return null;
  let best: CricketInteractable | null = null;
  let bestD = maxDist;
  for (const it of rt.interactables) {
    if ((it.buildingId ?? null) !== buildingId) continue;
    if (it.floor !== undefined && it.floor !== floor) continue;
    const r = Math.min(maxDist, it.radius);
    const d = Math.hypot(px - it.x, pz - it.z);
    if (d <= r && d < bestD) { best = it; bestD = d; }
  }
  return best;
}

export function updateStadiumRuntime(
  rt: StadiumRuntime | null,
  dt: number,
  timeSec: number,
  powerOnline: boolean,
  quality: QualityLevel,
  px: number,
  pz: number,
): void {
  if (!rt) return;

  // Power-gate scoreboard, floodlights, and Data Centre screen
  if (rt.scoreboardState.online !== powerOnline) {
    rt.scoreboardState.online = powerOnline;
    rt.refreshScoreboard();
    rt.refreshDataScreen(powerOnline);
    rt.setFloodlights(rt.floodlightsOn, powerOnline);
  }

  // Distance LOD for Low tier (target 30 FPS on OPPO A54 PowerVR GE8320)
  const distToStadium = Math.hypot(px - STADIUM_CENTER.x, pz - STADIUM_CENTER.z);
  rt.detailGroup.visible = quality !== 'low' || distToStadium < 95;

  // Smooth hinged gate / pavilion doors
  for (const d of rt.doors) {
    const target = d.isOpen ? d.openAngle : d.closedAngle;
    const diff = target - d.curAngle;
    if (Math.abs(diff) > 0.005) {
      d.curAngle += diff * Math.min(1, dt * 8);
      d.pivot.rotation.y = d.curAngle;
    }
  }

  // Blinking Data Centre server LEDs (off during blackout)
  for (const l of rt.dataLedMeshes) {
    const on = powerOnline && Math.sin(timeSec * 3.8 + l.phase) > 0.15;
    l.mesh.material = on ? l.onMat : l.offMat;
  }

  // Animated practice bowling-machine ball with gravity + bounce
  if (rt.practiceBall.active && rt.practiceBallMesh) {
    const b = rt.practiceBall;
    b.life -= dt;
    b.vy -= 9.81 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < 0.09) { b.y = 0.09; b.vy = Math.abs(b.vy) * 0.56; b.vx *= 0.86; b.vz *= 0.86; }
    rt.practiceBallMesh.position.set(b.x, b.y, b.z);
    if (b.life <= 0) { b.active = false; rt.practiceBallMesh.visible = false; }
  }
}
