// vehicleModels.ts — Shared procedural multi-part vehicle models (sedan, hatchback, SUV, van, auto-rickshaw, scooter, bus) with spinning wheels, blinkers, and drivers
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';

export type VehicleType = 'bus' | 'sedan' | 'hatchback' | 'suv' | 'van' | 'auto' | 'scooter';

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  wheelRadius: number;
  leftSignals: THREE.Mesh[];
  rightSignals: THREE.Mesh[];
  trimGroup: THREE.Group;
  riderGroup: THREE.Group;
}

export interface VehicleAssetLib {
  signalOffMat: THREE.MeshStandardMaterial;
  signalOnMat: THREE.MeshStandardMaterial;
  build(type: VehicleType, color: string, shirtIdx: number): VehicleRig;
  updateNightLights(nightFactor: number): void;
  dispose(): void;
}

export const SEDAN_COLORS = ['#9b4439', '#3f6278', '#c8c4b8', '#465e4c', '#7a5c46', '#2c3d52', '#8e7454', '#585c63'];
export const HATCH_COLORS = ['#c4573e', '#3d7d82', '#d4a63a', '#4d608a', '#b5b8bc', '#704d66', '#5e8254', '#a84e58'];
export const SUV_COLORS = ['#3b4954', '#635c4f', '#2f5244', '#854238', '#bcb8ae'];
export const VAN_COLORS = ['#dedad0', '#58748a', '#b5a892', '#4a6b5e'];
export const SCOOTER_COLORS = ['#c4573e', '#3c8078', '#d49a3a', '#4d608a', '#a8acb2', '#6b4968', '#4e7a48', '#b84255'];

export function createVehicleAssetLib(mats: MaterialLib): VehicleAssetLib {
  const ownGeos: THREE.BufferGeometry[] = [];
  const ownMats: THREE.Material[] = [];
  const paintCache = new Map<string, THREE.MeshStandardMaterial>();
  const tg = <T extends THREE.BufferGeometry>(g: T): T => (ownGeos.push(g), g);
  const tm = <T extends THREE.Material>(m: T): T => (ownMats.push(m), m);

  const headlightMat = tm(new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffe7a6', emissiveIntensity: 0.2, roughness: 0.18 }));
  const taillightMat = tm(new THREE.MeshStandardMaterial({ color: '#8f2424', emissive: '#e0332a', emissiveIntensity: 0.22, roughness: 0.28 }));
  const signalOffMat = tm(new THREE.MeshStandardMaterial({ color: '#8a5d1c', emissive: '#ff9d1a', emissiveIntensity: 0.0, roughness: 0.32 }));
  const signalOnMat = tm(new THREE.MeshStandardMaterial({ color: '#ffd068', emissive: '#ffa61a', emissiveIntensity: 2.1, roughness: 0.2 }));
  const tireMat = tm(new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: 0.9, metalness: 0.02 }));
  const alloyMat = tm(new THREE.MeshStandardMaterial({ color: '#c4ccd2', roughness: 0.28, metalness: 0.78 }));
  const darkTrimMat = tm(new THREE.MeshStandardMaterial({ color: '#2b3036', roughness: 0.65, metalness: 0.2 }));
  const chromeMat = tm(new THREE.MeshStandardMaterial({ color: '#d6dce0', roughness: 0.22, metalness: 0.85 }));
  const glassMat = tm(new THREE.MeshStandardMaterial({
    color: '#2c4252', roughness: 0.14, metalness: 0.42, transparent: true, opacity: 0.48, depthWrite: false,
  }));
  const creamMat = tm(new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.52 }));
  const autoCanopyMat = tm(new THREE.MeshStandardMaterial({ color: '#d9b528', roughness: 0.84, metalness: 0.04 }));
  const autoGreenMat = tm(new THREE.MeshStandardMaterial({ color: '#1f6e43', roughness: 0.42, metalness: 0.18 }));
  const busTealMat = tm(new THREE.MeshStandardMaterial({ color: '#2b7a78', roughness: 0.4, metalness: 0.18 }));
  const destBoardMat = tm(new THREE.MeshStandardMaterial({ color: '#1f262c', emissive: '#f4c158', emissiveIntensity: 0.45, roughness: 0.4 }));
  const hairMat = tm(new THREE.MeshStandardMaterial({ color: '#25211e', roughness: 0.92 }));
  const shirtMats = ['#3f6282', '#9e4d42', '#4c7552', '#a87d38', '#685078', '#465460'].map(
    (c) => tm(new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })),
  );
  const skinMats = ['#d6a985', '#c28d67', '#e0b999', '#a67452'].map(
    (c) => tm(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86 })),
  );
  const helmetMats = ['#d4483a', '#355c7d', '#e6b83e', '#2d2f33', '#f0ede4'].map(
    (c) => tm(new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.18 })),
  );

  const paintMat = (color: string) => {
    const existing = paintCache.get(color);
    if (existing) return existing;
    const m = tm(new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.28 }));
    paintCache.set(color, m);
    return m;
  };

  // Shared unit geometries
  const box = tg(new THREE.BoxGeometry(1, 1, 1));
  const shadowGeo = tg(new THREE.PlaneGeometry(1, 1)); shadowGeo.rotateX(-Math.PI / 2);
  const tireUnit = tg(new THREE.CylinderGeometry(1, 1, 1, 12)); tireUnit.rotateZ(Math.PI / 2);
  const rimUnit = tg(new THREE.CylinderGeometry(0.56, 0.56, 1.06, 8)); rimUnit.rotateZ(Math.PI / 2);
  const spokeUnit = tg(new THREE.BoxGeometry(1.12, 0.18, 1.12));
  const cylUnit = tg(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
  const domeUnit = tg(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const lampGeo = tg(new THREE.BoxGeometry(0.24, 0.13, 0.08));
  const sigGeo = tg(new THREE.BoxGeometry(0.11, 0.1, 0.09));

  const addShadow = (g: THREE.Group, sx: number, sz: number) => {
    const sh = new THREE.Mesh(shadowGeo, mats.contactShadow);
    sh.scale.set(sx, 1, sz); sh.position.y = 0.04; g.add(sh);
  };
  const makeWheel = (r: number, w: number, x: number, z: number): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(x, r, z);
    const tire = new THREE.Mesh(tireUnit, tireMat); tire.scale.set(w, r, r);
    const rim = new THREE.Mesh(rimUnit, alloyMat); rim.scale.set(w, r, r);
    const spoke = new THREE.Mesh(spokeUnit, darkTrimMat); spoke.scale.set(w, r * 0.9, r * 0.9);
    wg.add(tire, rim, spoke);
    return wg;
  };
  const makeDriver = (x: number, y: number, z: number, shirtIdx: number, withHelmet = false, scale = 1): THREE.Group => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.scale.setScalar(scale);
    const torso = new THREE.Mesh(box, shirtMats[shirtIdx % shirtMats.length]);
    torso.scale.set(0.36, 0.44, 0.22); torso.position.y = 0.22;
    const head = new THREE.Mesh(box, skinMats[shirtIdx % skinMats.length]);
    head.scale.set(0.22, 0.22, 0.22); head.position.set(0, 0.56, 0.02);
    dg.add(torso, head);
    if (withHelmet) {
      const h = new THREE.Mesh(domeUnit, helmetMats[shirtIdx % helmetMats.length]);
      h.scale.set(0.56, 0.52, 0.58); h.position.set(0, 0.62, 0.01);
      dg.add(h);
    } else {
      const hair = new THREE.Mesh(box, hairMat);
      hair.scale.set(0.24, 0.09, 0.24); hair.position.set(0, 0.67, 0.01);
      dg.add(hair);
    }
    return dg;
  };
  const addLights = (
    g: THREE.Group, lxArr: number[], ly: number, fz: number, rz: number,
    leftSignals: THREE.Mesh[], rightSignals: THREE.Mesh[], sigOffsetX = 0.16,
  ) => {
    for (const hx of lxArr) {
      const isLeft = hx > 0; // vehicle faces +Z: local +X is driver's left, -X is right
      const outSign = isLeft ? 1 : -1;
      const hl = new THREE.Mesh(lampGeo, headlightMat); hl.position.set(hx, ly, fz);
      const tl = new THREE.Mesh(lampGeo, taillightMat); tl.position.set(hx, ly, rz);
      const sf = new THREE.Mesh(sigGeo, signalOffMat); sf.position.set(hx + outSign * sigOffsetX, ly, fz + 0.005);
      const sr = new THREE.Mesh(sigGeo, signalOffMat); sr.position.set(hx + outSign * sigOffsetX, ly, rz - 0.005);
      g.add(hl, tl, sf, sr);
      if (isLeft) leftSignals.push(sf, sr); else rightSignals.push(sf, sr);
    }
  };
  const addPart = (parent: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number, pz: number, sx: number, sy: number, sz: number, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz); m.scale.set(sx, sy, sz); if (rx) m.rotation.x = rx;
    parent.add(m); return m;
  };

  const build = (type: VehicleType, color: string, shirtIdx: number): VehicleRig => {
    const group = new THREE.Group();
    const trimGroup = new THREE.Group();
    const riderGroup = new THREE.Group();
    group.add(trimGroup, riderGroup);
    const wheels: THREE.Object3D[] = [];
    const leftSignals: THREE.Mesh[] = [];
    const rightSignals: THREE.Mesh[] = [];
    const bodyMat = paintMat(color);

    if (type === 'bus') {
      const r = 0.42;
      addShadow(group, 3.0, 7.2);
      addPart(group, box, busTealMat, 0, 1.24, 0, 2.28, 1.66, 6.2);
      addPart(group, box, creamMat, 0, 2.32, 0, 2.24, 0.56, 6.16);
      addPart(group, box, creamMat, 0, 1.02, 0, 2.31, 0.14, 6.22); // belt stripe
      addPart(group, box, glassMat, 0, 1.84, -0.1, 2.3, 0.68, 5.05);
      addPart(group, box, glassMat, 0, 1.82, 3.09, 2.02, 0.74, 0.08);
      addPart(trimGroup, box, destBoardMat, 0, 2.42, 3.11, 1.48, 0.24, 0.06);
      addPart(trimGroup, box, creamMat, 0, 2.7, -0.7, 1.38, 0.24, 1.8); // roof AC pod
      addPart(trimGroup, box, creamMat, 0, 2.7, 1.5, 1.15, 0.2, 1.2);
      addPart(trimGroup, box, darkTrimMat, 0, 0.48, 3.14, 2.28, 0.22, 0.16); // bumpers
      addPart(trimGroup, box, darkTrimMat, 0, 0.48, -3.14, 2.28, 0.22, 0.16);
      for (const sx of [-1.22, 1.22]) addPart(trimGroup, box, darkTrimMat, sx, 1.9, 2.8, 0.12, 0.24, 0.08);
      riderGroup.add(makeDriver(0.55, 1.28, 2.38, shirtIdx, false, 1.0));
      for (const [wx, wz] of [[-1.08, 1.95], [1.08, 1.95], [-1.08, -1.95], [1.08, -1.95]]) {
        const w = makeWheel(r, 0.26, wx, wz); wheels.push(w); group.add(w);
      }
      addLights(group, [-0.72, 0.72], 0.74, 3.13, -3.13, leftSignals, rightSignals, 0.22);
      return { group, wheels, wheelRadius: r, leftSignals, rightSignals, trimGroup, riderGroup };
    }

    if (type === 'auto') {
      const r = 0.24;
      addShadow(group, 1.65, 2.95);
      addPart(group, box, autoGreenMat, 0, 0.56, -0.18, 1.28, 0.62, 1.98);
      addPart(group, box, autoGreenMat, 0, 0.66, 0.92, 0.86, 0.68, 0.58);
      addPart(group, box, autoCanopyMat, 0, 1.56, -0.12, 1.32, 0.18, 2.12); // canvas roof
      addPart(group, box, autoCanopyMat, 0, 1.22, -1.12, 1.28, 0.58, 0.16);
      addPart(group, box, glassMat, 0, 1.24, 0.86, 1.04, 0.44, 0.06, -0.18);
      for (const sx of [-0.6, 0.6]) {
        addPart(trimGroup, cylUnit, chromeMat, sx, 1.2, 0.66, 0.05, 0.68, 0.05);
        addPart(trimGroup, cylUnit, chromeMat, sx, 1.2, -0.92, 0.05, 0.68, 0.05);
      }
      addPart(trimGroup, box, darkTrimMat, 0, 0.36, -1.2, 1.22, 0.14, 0.12);
      riderGroup.add(makeDriver(0, 0.68, 0.32, shirtIdx, false, 0.92));
      const wF = makeWheel(r, 0.14, 0, 0.92);
      const wRL = makeWheel(r, 0.16, -0.58, -0.78);
      const wRR = makeWheel(r, 0.16, 0.58, -0.78);
      wheels.push(wF, wRL, wRR); group.add(wF, wRL, wRR);
      const hl = new THREE.Mesh(lampGeo, headlightMat); hl.scale.set(0.75, 0.9, 1); hl.position.set(0, 0.72, 1.22); group.add(hl);
      for (const sx of [-0.46, 0.46]) {
        const tl = new THREE.Mesh(lampGeo, taillightMat); tl.scale.set(0.65, 0.75, 1); tl.position.set(sx, 0.62, -1.18);
        const sf = new THREE.Mesh(sigGeo, signalOffMat); sf.position.set(sx, 0.72, 1.15);
        const sr = new THREE.Mesh(sigGeo, signalOffMat); sr.position.set(sx * 1.12, 0.62, -1.19);
        group.add(tl, sf, sr);
        if (sx > 0) leftSignals.push(sf, sr); else rightSignals.push(sf, sr);
      }
      return { group, wheels, wheelRadius: r, leftSignals, rightSignals, trimGroup, riderGroup };
    }

    if (type === 'scooter') {
      const r = 0.24;
      addShadow(group, 1.0, 1.88);
      addPart(group, box, bodyMat, 0, 0.42, -0.1, 0.48, 0.32, 1.26);
      addPart(group, box, bodyMat, 0, 0.72, 0.48, 0.46, 0.58, 0.26, -0.14); // apron
      addPart(group, box, darkTrimMat, 0, 0.62, -0.22, 0.38, 0.14, 0.68); // seat
      addPart(group, box, darkTrimMat, 0, 1.02, 0.42, 0.72, 0.06, 0.08); // handlebar
      addPart(trimGroup, box, chromeMat, 0, 0.64, -0.66, 0.42, 0.05, 0.12); // grab rail
      addPart(trimGroup, box, darkTrimMat, 0.22, 0.34, -0.44, 0.09, 0.09, 0.46); // exhaust
      for (const mx of [-0.3, 0.3]) addPart(trimGroup, box, darkTrimMat, mx, 1.14, 0.42, 0.1, 0.08, 0.04);
      riderGroup.add(makeDriver(0, 0.66, -0.16, shirtIdx, true, 0.96));
      const wF = makeWheel(r, 0.13, 0, 0.56);
      const wR = makeWheel(r, 0.14, 0, -0.56);
      wheels.push(wF, wR); group.add(wF, wR);
      const hl = new THREE.Mesh(lampGeo, headlightMat); hl.scale.set(0.68, 0.78, 1); hl.position.set(0, 0.94, 0.58); group.add(hl);
      const tl = new THREE.Mesh(lampGeo, taillightMat); tl.scale.set(0.68, 0.68, 1); tl.position.set(0, 0.54, -0.74); group.add(tl);
      for (const sx of [-0.24, 0.24]) {
        const sf = new THREE.Mesh(sigGeo, signalOffMat); sf.position.set(sx, 0.88, 0.55);
        const sr = new THREE.Mesh(sigGeo, signalOffMat); sr.position.set(sx, 0.52, -0.73);
        group.add(sf, sr);
        if (sx > 0) leftSignals.push(sf, sr); else rightSignals.push(sf, sr);
      }
      return { group, wheels, wheelRadius: r, leftSignals, rightSignals, trimGroup, riderGroup };
    }

    // 4-wheel road vehicles: sedan, hatchback, suv, van
    const cfg = type === 'hatchback'
      ? { bw: 1.72, bh: 0.62, bl: 3.35, cw: 1.5, ch: 0.58, cl: 1.98, cz: -0.34, r: 0.3, wb: 1.06, shz: 4.0 }
      : type === 'suv'
        ? { bw: 1.94, bh: 0.76, bl: 4.18, cw: 1.72, ch: 0.68, cl: 2.66, cz: -0.32, r: 0.37, wb: 1.32, shz: 4.9 }
        : type === 'van'
          ? { bw: 1.88, bh: 0.82, bl: 4.32, cw: 1.8, ch: 0.92, cl: 3.45, cz: -0.18, r: 0.34, wb: 1.38, shz: 5.0 }
          : { bw: 1.78, bh: 0.62, bl: 3.92, cw: 1.54, ch: 0.56, cl: 1.96, cz: -0.12, r: 0.32, wb: 1.22, shz: 4.55 };

    addShadow(group, cfg.bw + 0.55, cfg.shz);
    const bodyY = cfg.r + cfg.bh * 0.42;
    addPart(group, box, bodyMat, 0, bodyY, 0, cfg.bw, cfg.bh, cfg.bl);
    addPart(group, box, bodyMat, 0, bodyY + cfg.bh * 0.5 + cfg.ch * 0.48, cfg.cz, cfg.cw, cfg.ch, cfg.cl);
    addPart(group, box, glassMat, 0, bodyY + cfg.bh * 0.5 + cfg.ch * 0.46, cfg.cz, cfg.cw + 0.04, cfg.ch * 0.72, cfg.cl - 0.18);
    // Bumpers & mirrors in secondary trimGroup
    addPart(trimGroup, box, darkTrimMat, 0, cfg.r + 0.08, cfg.bl * 0.5 + 0.03, cfg.bw * 0.96, 0.16, 0.12);
    addPart(trimGroup, box, darkTrimMat, 0, cfg.r + 0.08, -cfg.bl * 0.5 - 0.03, cfg.bw * 0.96, 0.16, 0.12);
    for (const mx of [-cfg.bw * 0.5 - 0.06, cfg.bw * 0.5 + 0.06]) {
      addPart(trimGroup, box, darkTrimMat, mx, bodyY + cfg.bh * 0.52, cfg.cz + cfg.cl * 0.42, 0.12, 0.1, 0.08);
    }
    if (type === 'suv') {
      // Roof rails + rear spare tire cover
      for (const rx of [-cfg.cw * 0.4, cfg.cw * 0.4]) addPart(trimGroup, box, darkTrimMat, rx, bodyY + cfg.bh * 0.5 + cfg.ch + 0.06, cfg.cz, 0.06, 0.06, cfg.cl * 0.8);
      addPart(trimGroup, cylUnit, darkTrimMat, 0, bodyY + 0.2, -cfg.bl * 0.5 - 0.12, 0.68, 0.22, 0.68);
      const sp = trimGroup.children[trimGroup.children.length - 1]; sp.rotation.x = Math.PI * 0.5;
    } else if (type === 'van') {
      addPart(trimGroup, box, creamMat, 0, bodyY + 0.05, 0, cfg.bw + 0.02, 0.12, cfg.bl * 0.96); // side stripe
    }
    // Seated driver clearly visible through windshield
    riderGroup.add(makeDriver(0.36, bodyY + cfg.bh * 0.15, cfg.cz + 0.26, shirtIdx, false, 0.9));
    for (const [wx, wz] of [[-cfg.bw * 0.48, cfg.wb], [cfg.bw * 0.48, cfg.wb], [-cfg.bw * 0.48, -cfg.wb], [cfg.bw * 0.48, -cfg.wb]]) {
      const w = makeWheel(cfg.r, 0.22, wx, wz); wheels.push(w); group.add(w);
    }
    addLights(group, [-cfg.bw * 0.34, cfg.bw * 0.34], bodyY + 0.06, cfg.bl * 0.5 + 0.02, -cfg.bl * 0.5 - 0.02, leftSignals, rightSignals, 0.18);
    return { group, wheels, wheelRadius: cfg.r, leftSignals, rightSignals, trimGroup, riderGroup };
  };

  return {
    signalOffMat,
    signalOnMat,
    build,
    updateNightLights: (nightFactor) => {
      headlightMat.emissiveIntensity = 0.2 + nightFactor * 2.2;
      taillightMat.emissiveIntensity = 0.22 + nightFactor * 1.4;
      destBoardMat.emissiveIntensity = 0.35 + nightFactor * 0.95;
    },
    dispose: () => {
      ownGeos.forEach((g) => g.dispose());
      ownMats.forEach((m) => m.dispose());
    },
  };
}
