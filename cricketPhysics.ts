// cricketPhysics.ts — Deterministic delivery physics, pitch/shot map coordinates, umpire signals & manual play modifier
import type { DeliveryPhysics, ManualBallInput, UmpireSignal } from './cricketEconomyTypes';
import type { DeliveryOutcome } from './cricketMatchTypes';

export function resolveUmpireSignal(outcome: DeliveryOutcome, isWicket: boolean): UmpireSignal {
  if (isWicket) return 'out';
  if (outcome === '4') return 'four';
  if (outcome === '6') return 'six';
  if (outcome === 'wide') return 'wide';
  if (outcome === 'noball') return 'noball';
  return 'none';
}

/** Adjusts the base delivery roll when a human player manually bats or bowls. */
export function applyManualPlayModifier(
  baseRoll: number,
  edge: number,
  input: ManualBallInput | undefined,
): { roll: number; edge: number } {
  if (!input) return { roll: baseRoll, edge };
  if (input.mode === 'bat') {
    const timing = Math.max(0, Math.min(1, input.timing ?? 0.5));
    const quality = 1 - Math.abs(timing - 0.5) * 2; // 1 = perfect timing, 0 = mistimed
    const loftRisk = input.shotDir === 'loft' ? 0.08 : -0.02;
    const boostedEdge = Math.max(-0.22, Math.min(0.35, edge + (quality - 0.45) * 0.28 - loftRisk * 0.3));
    const shiftedRoll = input.shotDir === 'loft' && quality > 0.65
      ? Math.max(0, Math.min(0.999, baseRoll + 0.14 * quality))
      : Math.max(0, Math.min(0.999, baseRoll + (quality - 0.5) * 0.18));
    return { roll: shiftedRoll, edge: boostedEdge };
  }
  // Manual bowling: tight line + yorker/good length improves accuracy and wicket threat
  const lineBonus = input.line === 'stumps' ? 0.06 : input.line === 'off' ? 0.04 : -0.02;
  const lenBonus = input.length === 'yorker' ? 0.07 : input.length === 'good' ? 0.05 : 0.0;
  return {
    roll: Math.max(0, Math.min(0.999, baseRoll - (lineBonus + lenBonus) * 0.45)),
    edge: Math.max(-0.25, Math.min(0.25, edge - (lineBonus + lenBonus))),
  };
}

/** Computes deterministic 3D pitch bounce & shot-map trajectory metadata for each ball. */
export function computeDeliveryPhysics(
  outcome: DeliveryOutcome,
  isWicket: boolean,
  isBowlerFast: boolean,
  rng: () => number,
  manual?: ManualBallInput,
): DeliveryPhysics {
  let pitchX = (rng() - 0.5) * 1.1;
  let pitchZ = -2 + rng() * 9.5; // 22-yard pitch centered at 0, striker near +8.8
  if (manual?.mode === 'bowl') {
    pitchX = manual.line === 'off' ? 0.45 : manual.line === 'leg' ? -0.45 : 0.05;
    pitchZ = manual.length === 'yorker' ? 8.2 : manual.length === 'short' ? -2.2 : 4.2;
  }
  if (outcome === 'wide') pitchX = (rng() < 0.5 ? -1 : 1) * (1.15 + rng() * 0.35);

  const swing = Number(((rng() - 0.5) * (isBowlerFast ? 0.55 : 0.18)).toFixed(3));
  const spin = Number(((rng() - 0.5) * (isBowlerFast ? 0.12 : 0.65)).toFixed(3));
  const bounce = Number((0.42 + rng() * (pitchZ < 1 ? 0.55 : 0.25)).toFixed(3));
  const speedKmh = Math.round((isBowlerFast ? 124 : 84) + rng() * 18);

  let angle = (rng() - 0.5) * Math.PI * 1.7;
  if (manual?.mode === 'bat') {
    angle = manual.shotDir === 'off' ? -0.75 : manual.shotDir === 'leg' ? 0.78 : manual.shotDir === 'loft' ? (rng() - 0.5) * 0.5 : 0;
  }

  let dist = 0;
  let loft = 0.2;
  if (outcome === 'dot' || isWicket || outcome === 'wide' || outcome === 'noball') {
    dist = outcome === 'caught' ? 14 + rng() * 18 : 2 + rng() * 4;
    loft = outcome === 'caught' ? 5.2 + rng() * 3.0 : 0.5;
  } else if (outcome === '1') { dist = 12 + rng() * 10; loft = 1.2; }
  else if (outcome === '2') { dist = 20 + rng() * 10; loft = 2.0; }
  else if (outcome === '3') { dist = 26 + rng() * 9; loft = 2.4; }
  else if (outcome === '4') { dist = 35 + rng() * 3; loft = 1.9 + rng() * 1.2; }
  else if (outcome === '6') { dist = 42 + rng() * 8; loft = 8.5 + rng() * 4.2; }

  return {
    pitchX: Number(pitchX.toFixed(2)),
    pitchZ: Number(pitchZ.toFixed(2)),
    swing, spin, bounce, speedKmh,
    shotX: Number((Math.sin(angle) * dist).toFixed(2)),
    shotZ: Number((-Math.cos(angle) * dist).toFixed(2)),
    loft: Number(loft.toFixed(2)),
    signal: resolveUmpireSignal(outcome, isWicket),
  };
}
