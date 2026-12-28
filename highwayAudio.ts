// highwayAudio.ts — Procedural local nature ambience for the Imperial Highway (wind, birdsong, pond frogs/water)
import { HIGHWAY_BOUNDS, HIGHWAY_POND } from './imperialConfig';
import type { AudioSettings } from './townAudio';
import type { WeatherSnapshot } from './weatherSystem';

export interface HighwayAudio {
  unlock(): void;
  update(dt: number, px: number, pz: number, hour: number, weather: WeatherSnapshot, settings: AudioSettings): void;
  dispose(): void;
}

export function createHighwayAudio(): HighwayAudio {
  let ctx: AudioContext | null = null;
  let grassGain: GainNode | null = null;
  let grassFilter: BiquadFilterNode | null = null;
  let waterGain: GainNode | null = null;
  let chirpTimer = 2.2;
  let frogTimer = 3.5;

  const ensure = () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, sr * 2, sr);
      const data = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < data.length; i++) {
        lp = lp * 0.94 + (Math.random() * 2 - 1) * 0.06;
        data[i] = lp * 2.2;
      }
      const mkLoop = (freq: number, q: number): [GainNode, BiquadFilterNode] => {
        const src = ctx!.createBufferSource();
        src.buffer = buf; src.loop = true;
        const filt = ctx!.createBiquadFilter();
        filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = q;
        const g = ctx!.createGain(); g.gain.value = 0;
        src.connect(filt); filt.connect(g); g.connect(ctx!.destination);
        src.start();
        return [g, filt];
      };
      [grassGain, grassFilter] = mkLoop(520, 0.9);
      [waterGain] = mkLoop(880, 1.4);
    } catch { ctx = null; }
  };

  const chirp = (vol: number) => {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const base = 2400 + Math.random() * 1400;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.2);
  };

  const frog = (vol: number) => {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(118, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.18);
  };

  return {
    unlock: ensure,
    update: (dt, px, pz, hour, weather, settings) => {
      if (!ctx || ctx.state !== 'running') return;
      const inBand = pz < HIGHWAY_BOUNDS.maxZ + 12 && pz > HIGHWAY_BOUNDS.minZ - 10;
      const hwyWeight = !inBand ? 0 : Math.min(1,
        (HIGHWAY_BOUNDS.maxZ + 12 - pz) / 18,
        (pz - (HIGHWAY_BOUNDS.minZ - 10)) / 18,
      );
      const busVol = settings.muted ? 0 : settings.master * settings.ambience * hwyWeight;
      const t = ctx.currentTime;
      if (grassGain && grassFilter) {
        const wf = Math.min(1, weather.windKmh / 35);
        grassGain.gain.setTargetAtTime(busVol * (0.04 + wf * 0.09), t, 0.25);
        grassFilter.frequency.setTargetAtTime(420 + wf * 480, t, 0.3);
      }
      const pondDist = Math.hypot(px - HIGHWAY_POND.x, pz - HIGHWAY_POND.z);
      const pondWeight = Math.max(0, 1 - pondDist / 46);
      if (waterGain) waterGain.gain.setTargetAtTime(busVol * pondWeight * 0.075, t, 0.25);
      if (busVol < 0.01 || weather.rainIntensity > 0.45) return;
      if (hour >= 5.2 && hour <= 18.5) {
        chirpTimer -= dt;
        if (chirpTimer <= 0) { chirpTimer = 2.6 + Math.random() * 3.8; chirp(busVol * 0.042); }
      }
      if (pondWeight > 0.22 && (hour >= 17.5 || hour <= 7.2)) {
        frogTimer -= dt;
        if (frogTimer <= 0) { frogTimer = 3.2 + Math.random() * 4.5; frog(busVol * pondWeight * 0.036); }
      }
    },
    dispose: () => { try { ctx?.close(); } catch { /* ignore */ } ctx = null; },
  };
}
