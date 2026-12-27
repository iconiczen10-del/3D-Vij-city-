// buildVijMotors.ts — Glass-front Vij Motors showroom displaying cycle, scooter, bike, auto, car, plus staffed repair bay
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import { VIJ_MOTORS_POS } from './transportEconomy';

function makeMotorsSign(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#142d4c'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif'; ctx.fillText('VIJ MOTORS', 256, 48);
  ctx.fillStyle = '#93c5fd'; ctx.font = '600 18px system-ui, sans-serif'; ctx.fillText('SHOWROOM  •  CYCLES  •  CARS  •  REPAIR BAY', 256, 76);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeMiniDisplayModel(kind: 'cycle' | 'scooter' | 'bike' | 'auto' | 'car', color: string, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  const body = mats.solid(color, 0.35, 0.45);
  const tire = mats.solid('#1f2328', 0.85, 0.05);
  const glass = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.48 });
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.16, 10); wheelGeo.rotateZ(Math.PI / 2);

  if (kind === 'car') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 3.6), body); hull.position.y = 0.62; g.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 1.85), glass); cabin.position.set(0, 1.18, -0.15); g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 1.75), body); roof.position.set(0, 1.48, -0.15); g.add(roof);
    for (const [wx, wz] of [[-0.86, 1.1], [0.86, 1.1], [-0.86, -1.1], [0.86, -1.1]]) {
      const w = new THREE.Mesh(wheelGeo, tire); w.position.set(wx, 0.32, wz); g.add(w);
    }
  } else if (kind === 'auto') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 2.35), mats.solid('#eab308', 0.45, 0.15)); base.position.y = 0.52; g.add(base);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.86, 1.65), mats.solid('#166534', 0.72, 0.05)); canopy.position.set(0, 1.2, -0.25); g.add(canopy);
    for (const [wx, wz] of [[0, 0.95], [-0.66, -0.82], [0.66, -0.82]]) {
      const w = new THREE.Mesh(wheelGeo, tire); w.position.set(wx, 0.28, wz); w.scale.setScalar(0.84); g.add(w);
    }
  } else {
    const thick = kind === 'cycle' ? 0.12 : 0.36;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.42, 1.55), body); frame.position.y = 0.62; g.add(frame);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.46), tire); seat.position.set(0, 0.86, -0.22); g.add(seat);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.08), mats.galvMetal); handle.position.set(0, 1.04, 0.48); g.add(handle);
    for (const wz of [-0.58, 0.58]) {
      const w = new THREE.Mesh(wheelGeo, tire); w.position.set(0, 0.3, wz); w.scale.set(kind === 'cycle' ? 0.5 : 0.9, 0.9, 0.9); g.add(w);
    }
  }
  return g;
}

export function buildVijMotors(mats: MaterialLib, parent: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  g.name = 'vij_motors';
  const { x, z, w, d } = VIJ_MOTORS_POS;
  g.position.set(x, 0, z);

  const slabMat = mats.solid('#d5d9dd', 0.68, 0.06);
  const wallMat = mats.solid('#e5e9ee', 0.65, 0.05);
  const steelMat = mats.solid('#1e3a5f', 0.48, 0.35);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.34, depthWrite: false });

  // Showroom slab & polished tiled interior floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), slabMat);
  floor.position.y = 0.09; floor.receiveShadow = true; g.add(floor);

  // Back wall (W) + North/South partial walls + open glass East storefront
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, d), wallMat);
  backWall.position.set(-w / 2 + 0.16, 2.2, 0); g.add(backWall);
  for (const sz of [-d / 2 + 0.16, d / 2 - 0.16]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 4.4, 0.32), wallMat);
    sw.position.set(-w * 0.25, 2.2, sz); g.add(sw);
  }
  const glassEast = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.85, d - 0.6), glassMat);
  glassEast.position.set(w / 2 - 0.12, 2.02, 0); g.add(glassEast);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.36, d + 1.2), steelMat);
  roof.position.y = 4.55; roof.castShadow = true; g.add(roof);

  // Illuminated fascia sign facing East Connector Ave
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 8.8), new THREE.MeshStandardMaterial({ map: makeMotorsSign(), roughness: 0.42 }));
  sign.position.set(w / 2 + 0.65, 5.15, 0); g.add(sign);

  // Showroom display fleet (enterable/inspectable prototypes)
  const displays: Array<['cycle' | 'scooter' | 'bike' | 'auto' | 'car', string, number, number, number]> = [
    ['car', '#2563eb', 2.4, -2.5, Math.PI / 2],
    ['auto', '#eab308', 2.2, 2.4, Math.PI / 2],
    ['bike', '#dc2626', -2.2, -3.4, Math.PI / 2.2],
    ['scooter', '#0d9488', -2.4, -0.4, Math.PI / 2],
    ['cycle', '#f97316', -2.5, 2.6, Math.PI / 2],
  ];
  for (const [kind, color, lx, lz, ry] of displays) {
    const m = makeMiniDisplayModel(kind, color, mats);
    m.position.set(lx, 0.18, lz); m.rotation.y = ry;
    g.add(m);
  }

  // Open side repair bay (south side at z = +8) with hydraulic lift posts & tool bench
  const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.14, 5.4), mats.solid('#8b9094', 0.85, 0.05));
  bayFloor.position.set(0, 0.07, d / 2 + 2.7); g.add(bayFloor);
  for (const [lx, lz] of [[-2.0, d / 2 + 1.4], [2.0, d / 2 + 1.4], [-2.0, d / 2 + 4.1], [2.0, d / 2 + 4.1]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.24), mats.solid('#d97706', 0.55, 0.25));
    post.position.set(lx, 1.3, lz); g.add(post);
  }
  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.72), mats.solid('#991b1b', 0.55, 0.35));
  bench.position.set(-4.2, 0.55, d / 2 + 2.8); g.add(bench);

  parent.add(g);
  return g;
}
