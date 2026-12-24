// buildProps.ts — Street/park lamps with night glow pools, benches, square fountain, park gazebo, and flower beds
import * as THREE from 'three';
import { buildTrees } from './buildTrees';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

export function buildProps(plan: TownPlan, mats: MaterialLib, parent: THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  buildTrees(plan.trees, mats, group);

  // Street & Park lamps + soft additive ground light pools (fast on budget mobile GPUs)
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.1, 1, 7);
  const poolGeo = new THREE.PlaneGeometry(8.5, 8.5);
  for (const lamp of plan.lamps) {
    const lg = new THREE.Group();
    lg.position.set(lamp.x, 0, lamp.z);
    lg.rotation.y = lamp.rotY;
    const pole = new THREE.Mesh(poleGeo, mats.lampPole);
    pole.scale.y = lamp.height;
    pole.position.y = lamp.height / 2;
    lg.add(pole);
    if (lamp.style === 'street') {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.35), mats.lampPole);
      arm.position.set(0, lamp.height - 0.1, 0.6);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.64), mats.lampPole);
      hood.position.set(0, lamp.height - 0.16, 1.15);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.5), mats.lampBulb);
      bulb.position.set(0, lamp.height - 0.24, 1.15);
      lg.add(arm, hood, bulb);
    } else {
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), mats.lampBulb);
      globe.position.y = lamp.height + 0.15;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 8), mats.lampPole);
      cap.position.y = lamp.height + 0.42;
      lg.add(globe, cap);
    }
    const pool = new THREE.Mesh(poolGeo, mats.glowPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.115, lamp.style === 'street' ? 1.1 : 0);
    lg.add(pool);
    group.add(lg);
  }

  // Wooden benches
  for (const bn of plan.benches) {
    const bg = new THREE.Group();
    bg.position.set(bn.x, 0, bn.z);
    bg.rotation.y = bn.rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.09, 0.52), mats.wood);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.46, 0.08), mats.wood);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.15;
    [-0.75, 0.75].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.48), mats.darkMetal);
      leg.position.set(lx, 0.23, 0);
      bg.add(leg);
    });
    bg.add(seat, back);
    group.add(bg);
  }

  // Central Square tiered stone fountain
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(plan.square.fountainR, plan.square.fountainR + 0.25, 0.65, 24), mats.concrete);
  rim.position.y = 0.32;
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(plan.square.fountainR - 0.28, 24), mats.solid('#3f8ea3', 0.1, 0.3));
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.y = 0.58;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.3, 14), mats.concrete);
  col.position.y = 1.25;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.65, 0.55, 18), mats.concrete);
  bowl.position.y = 2.05;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.solid('#c8b896', 0.45, 0.3));
  finial.position.y = 2.65;
  group.add(rim, fWater, col, bowl, finial);

  // Town Park octagonal gazebo pavilion
  const gz = new THREE.Group();
  gz.position.set(plan.park.gazeboX, 0, plan.park.gazeboZ);
  const gDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.5, 0.45, 8), mats.wood);
  gDeck.position.y = 0.22;
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2.1, 8), mats.roof('#4f575f'));
  gRoof.position.y = 4.1;
  gRoof.castShadow = true;
  gz.add(gDeck, gRoof);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.0, 6), mats.solid('#ece6da', 0.7, 0.05));
    p.position.set(Math.cos(a) * 2.85, 1.9, Math.sin(a) * 2.85);
    gz.add(p);
  }
  group.add(gz);

  // Flower beds
  for (const fl of plan.flowers) {
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(fl.r, fl.r + 0.1, 0.18, 9), mats.solid('#486336', 0.94, 0));
    bed.position.set(fl.x, 0.09, fl.z);
    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(fl.r * 0.52, 0), mats.solid(fl.color, 0.78, 0));
    bloom.scale.set(1.2, 0.55, 1.2);
    bloom.position.set(fl.x, 0.26, fl.z);
    group.add(bed, bloom);
  }

  parent.add(group);
  return group;
}
