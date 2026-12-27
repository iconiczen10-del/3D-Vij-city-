// cricketMatchVisuals.ts — Lightweight 3D live cricket ball trajectory, pitch bounce, and floating umpire signal sprite
import * as THREE from 'three';
import { STADIUM_CENTER } from './cricketConfig';
import type { DeliveryPhysics, UmpireSignal } from './cricketEconomyTypes';

import { computeBallWorldPos, DELIVERY_TOTAL_SEC, deriveBallTimingState, type DeliveryPhase } from './cricketPoses';

export interface CricketMatchVisuals {
  triggerDelivery(physics: DeliveryPhysics): void;
  update(dt: number, quality: 'low' | 'medium' | 'high'): void;
  getPhase(): DeliveryPhase;
  dispose(): void;
}

const SIGNAL_LABELS: Record<UmpireSignal, { text: string; bg: string }> = {
  none: { text: '', bg: '#000000' },
  four: { text: 'FOUR!', bg: '#1d5fa7' },
  six: { text: 'SIX!', bg: '#1b6e42' },
  out: { text: 'OUT!', bg: '#b83227' },
  wide: { text: 'WIDE', bg: '#8a6210' },
  noball: { text: 'NO BALL', bg: '#9e471a' },
};

export function createCricketMatchVisuals(parent: THREE.Group): CricketMatchVisuals {
  const ballGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const ballMat = new THREE.MeshStandardMaterial({ color: '#9c1f1f', roughness: 0.35, metalness: 0.12 });
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballMesh.visible = false;
  parent.add(ballMesh);

  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (canvas) { canvas.width = 256; canvas.height = 96; }
  const tex = canvas ? new THREE.CanvasTexture(canvas) : null;
  const spriteMat = tex
    ? new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
    : null;
  const sprite = spriteMat ? new THREE.Sprite(spriteMat) : null;
  if (sprite) {
    sprite.scale.set(4.6, 1.72, 1);
    sprite.position.set(STADIUM_CENTER.x + 0.5, 3.8, STADIUM_CENTER.z - 12.2);
    sprite.visible = false;
    parent.add(sprite);
  }

  let active = false;
  let elapsed = 0;
  let cur: DeliveryPhysics | null = null;
  let signalTimer = 0;
  let curPhase: DeliveryPhase = 'idle';

  const drawSignal = (sig: UmpireSignal) => {
    if (!canvas || !tex || !sprite) return;
    if (sig === 'none') { sprite.visible = false; return; }
    const info = SIGNAL_LABELS[sig];
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = info.bg;
    ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.strokeStyle = '#f4f0e6';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.text, canvas.width / 2, canvas.height / 2 + 2);
    tex.needsUpdate = true;
    sprite.visible = true;
    signalTimer = 2.0;
  };

  const triggerDelivery = (physics: DeliveryPhysics) => {
    cur = physics; elapsed = 0; active = true; ballMesh.visible = true; curPhase = 'runup';
    drawSignal('none');
  };

  const update = (dt: number, quality: 'low' | 'medium' | 'high') => {
    if (signalTimer > 0) {
      signalTimer -= dt;
      if (sprite && signalTimer <= 0) sprite.visible = false;
    }
    if (!active || !cur) { curPhase = 'idle'; return; }
    elapsed += dt;
    const timing = deriveBallTimingState(elapsed, DELIVERY_TOTAL_SEC);
    curPhase = timing.phase;
    const pos = computeBallWorldPos(timing, cur, STADIUM_CENTER.x, STADIUM_CENTER.z, quality === 'low' ? 0.72 : 1.0);
    ballMesh.visible = pos.visible;
    ballMesh.position.set(pos.x, pos.y, pos.z);
    if (timing.phase === 'signal' && signalTimer <= 0 && cur.signal !== 'none') drawSignal(cur.signal);
    if (elapsed >= DELIVERY_TOTAL_SEC) {
      active = false; ballMesh.visible = false; curPhase = 'idle';
      if (cur.signal !== 'none' && signalTimer <= 0) drawSignal(cur.signal);
    }
  };

  const dispose = () => {
    ballGeo.dispose(); ballMat.dispose();
    tex?.dispose(); spriteMat?.dispose();
    parent.remove(ballMesh);
    if (sprite) parent.remove(sprite);
  };

  return { triggerDelivery, update, getPhase: () => curPhase, dispose };
}
