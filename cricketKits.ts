// cricketKits.ts — Shared-geometry team jerseys (stripes/chest band), caps, helmets, pads, gloves, bats & umpire coats
import * as THREE from 'three';
import { makeTeamJerseyTexture } from './cricketJerseyTex';
import type { NpcAgent } from './npcTypes';

export interface CricketKitGeos {
  pad: THREE.BoxGeometry;
  glove: THREE.BoxGeometry;
  jersey: THREE.BoxGeometry;
  helmet: THREE.BoxGeometry;
  visor: THREE.BoxGeometry;
  capCrown: THREE.CylinderGeometry;
  capPeak: THREE.BoxGeometry;
  batBlade: THREE.BoxGeometry;
  batHandle: THREE.CylinderGeometry;
  umpCoat: THREE.BoxGeometry;
  umpHatBrim: THREE.CylinderGeometry;
  umpHatTop: THREE.CylinderGeometry;
  staffCap: THREE.BoxGeometry;
  dispose(): void;
}

export interface CricketKitHandle {
  bat?: THREE.Group;
  helmet?: THREE.Group;
  cap?: THREE.Group;
  pads?: THREE.Object3D[];
  materials: THREE.Material[];
}

export function createCricketKitGeos(): CricketKitGeos {
  const pad = new THREE.BoxGeometry(0.16, 0.36, 0.07);
  const glove = new THREE.BoxGeometry(0.13, 0.13, 0.14);
  const jersey = new THREE.BoxGeometry(0.45, 0.52, 0.27);
  const helmet = new THREE.BoxGeometry(0.30, 0.24, 0.30);
  const visor = new THREE.BoxGeometry(0.28, 0.06, 0.12);
  const capCrown = new THREE.CylinderGeometry(0.15, 0.16, 0.11, 10);
  const capPeak = new THREE.BoxGeometry(0.22, 0.03, 0.16);
  const batBlade = new THREE.BoxGeometry(0.10, 0.56, 0.04);
  const batHandle = new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6);
  const umpCoat = new THREE.BoxGeometry(0.45, 0.68, 0.27);
  const umpHatBrim = new THREE.CylinderGeometry(0.26, 0.26, 0.03, 10);
  const umpHatTop = new THREE.CylinderGeometry(0.14, 0.16, 0.13, 10);
  const staffCap = new THREE.BoxGeometry(0.27, 0.07, 0.32);
  return {
    pad, glove, jersey, helmet, visor, capCrown, capPeak, batBlade, batHandle, umpCoat, umpHatBrim, umpHatTop, staffCap,
    dispose: () => {
      pad.dispose(); glove.dispose(); jersey.dispose(); helmet.dispose(); visor.dispose();
      capCrown.dispose(); capPeak.dispose(); batBlade.dispose(); batHandle.dispose();
      umpCoat.dispose(); umpHatBrim.dispose(); umpHatTop.dispose(); staffCap.dispose();
    },
  };
}

export function getKitColors(occ: string): { role: 'falcons' | 'titans' | 'umpire' | 'staff' | null; shirt?: string; accent?: string; pants?: string } {
  if (occ.startsWith('Falcons ')) return { role: 'falcons', shirt: '#1654a8', accent: '#f2c14e', pants: '#0f2f5c' };
  if (occ.startsWith('Titans ')) return { role: 'titans', shirt: '#b91c1c', accent: '#f8fafc', pants: '#691818' };
  if (occ === 'Umpire') return { role: 'umpire', shirt: '#f4f4ee', accent: '#23303a', pants: '#23303a' };
  if (occ === 'Ground Staff') return { role: 'staff', shirt: '#2f8a4c', accent: '#d8e84a', pants: '#2c3d31' };
  if (occ === 'Ticket Staff') return { role: 'staff', shirt: '#1b6e42', accent: '#f2d16b', pants: '#243038' };
  if (occ === 'Bakery Owner') return { role: 'staff', shirt: '#c25e2a', accent: '#f4e8d1', pants: '#3b2b20' };
  if (occ === 'Head Coach') return { role: 'staff', shirt: '#1f3652', accent: '#e0eaf5', pants: '#1b2633' };
  if (occ === 'Team Physio') return { role: 'staff', shirt: '#f0f4f5', accent: '#228c88', pants: '#2b474d' };
  if (occ === 'Match Analyst') return { role: 'staff', shirt: '#3a4a5e', accent: '#7ec4cf', pants: '#222a33' };
  if (occ === 'Board Chairman') return { role: 'staff', shirt: '#2c3645', accent: '#d4b25f', pants: '#1e242e' };
  return { role: null };
}

export function attachCricketKit(
  npc: NpcAgent, geos: CricketKitGeos, head: THREE.Group, body: THREE.Group,
  leftArm: THREE.Group, rightArm: THREE.Group, leftLeg: THREE.Group, rightLeg: THREE.Group,
): CricketKitHandle | null {
  const kit = getKitColors(npc.occupation);
  if (!kit.role) return null;
  const mats: THREE.Material[] = [];
  const mkMat = (hex: string, rough = 0.65) => {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.06 });
    mats.push(m); return m;
  };

  if (kit.role === 'umpire') {
    const coat = new THREE.Mesh(geos.umpCoat, mkMat('#f4f4ee', 0.72)); coat.position.y = 0.88; body.add(coat);
    const hatMat = mkMat('#f0ede2', 0.78);
    const brim = new THREE.Mesh(geos.umpHatBrim, hatMat); brim.position.y = 0.16;
    const crown = new THREE.Mesh(geos.umpHatTop, hatMat); crown.position.y = 0.23;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 10), mkMat('#23303a', 0.65));
    band.position.y = 0.19; head.add(brim, crown, band);
    return { materials: mats };
  }
  if (kit.role === 'staff') {
    const cap = new THREE.Mesh(geos.staffCap, mkMat(kit.accent ?? '#f2d16b', 0.62));
    cap.position.set(0, 0.16, 0.05); head.add(cap);
    return { materials: mats };
  }

  // Striped / chest-banded jersey shell
  const jTex = makeTeamJerseyTexture(kit.role);
  const jMat = new THREE.MeshStandardMaterial({ map: jTex, roughness: 0.68 });
  mats.push(jMat);
  const jersey = new THREE.Mesh(geos.jersey, jMat); jersey.position.set(0, 1.0, 0); body.add(jersey);

  const padMat = mkMat(kit.role === 'falcons' ? '#f2f4f8' : '#f4eee6', 0.55);
  const helmetMat = mkMat(kit.shirt ?? '#1654a8', 0.42);
  const accentMat = mkMat(kit.accent ?? '#f2c14e', 0.5);
  const lPad = new THREE.Mesh(geos.pad, padMat); lPad.position.set(0, -0.36, 0.09); leftLeg.add(lPad);
  const rPad = new THREE.Mesh(geos.pad, padMat); rPad.position.set(0, -0.36, 0.09); rightLeg.add(rPad);
  const lGlove = new THREE.Mesh(geos.glove, padMat); lGlove.position.set(0, -0.44, 0.02); leftArm.add(lGlove);
  const rGlove = new THREE.Mesh(geos.glove, padMat); rGlove.position.set(0, -0.44, 0.02); rightArm.add(rGlove);

  // Distinct team helmet + visor AND team cap (for fielders/non-batters)
  const helmetGrp = new THREE.Group();
  const hShell = new THREE.Mesh(geos.helmet, helmetMat); hShell.position.set(0, 0.04, 0);
  const hVisor = new THREE.Mesh(geos.visor, accentMat); hVisor.position.set(0, 0.03, 0.18);
  helmetGrp.add(hShell, hVisor); head.add(helmetGrp);

  const capGrp = new THREE.Group();
  const crown = new THREE.Mesh(geos.capCrown, helmetMat); crown.position.set(0, 0.13, 0);
  const peak = new THREE.Mesh(geos.capPeak, accentMat); peak.position.set(0, 0.09, 0.15);
  capGrp.add(crown, peak); head.add(capGrp);

  const batGrp = new THREE.Group();
  const blade = new THREE.Mesh(geos.batBlade, mkMat('#d9b677', 0.72)); blade.position.set(0, -0.34, 0.04);
  const handle = new THREE.Mesh(geos.batHandle, accentMat); handle.position.set(0, 0.02, 0.04);
  batGrp.add(blade, handle); batGrp.position.set(0, -0.42, 0.05); batGrp.rotation.x = 0.28; rightArm.add(batGrp);

  return { bat: batGrp, helmet: helmetGrp, cap: capGrp, pads: [lPad, rPad, lGlove, rGlove], materials: mats };
}

export function updateCricketKitVisibility(kit: CricketKitHandle | undefined, npc: NpcAgent): void {
  if (!kit) return;
  const pose = npc.cricketPose ?? '';
  const isBatting = pose === 'bat_stance' || pose === 'bat_shot' || pose === 'bat_run';
  const isKeeper = npc.occupation.includes('Keeper') && (pose === 'keeper_crouch' || pose === 'field_catch');
  const showHelmet = isBatting || isKeeper;
  if (kit.bat) kit.bat.visible = isBatting || pose === 'warmup_stretch';
  if (kit.helmet) kit.helmet.visible = showHelmet;
  if (kit.cap) kit.cap.visible = !showHelmet && !pose.includes('change');
  if (kit.pads) for (const p of kit.pads) p.visible = isBatting || isKeeper || pose === 'warmup_stretch';
}
