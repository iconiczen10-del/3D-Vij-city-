// breakableAudio.ts — Procedural local Web Audio synthesizer for impacts, shatters, blasts, and collapses
import type { BreakableMaterial } from './breakableTypes';

export interface BreakableAudio {
  unlock(): void;
  playImpact(material: BreakableMaterial, severity: number): void;
  playBlast(): void;
  playCollapse(): void;
  playBlackout(): void;
  dispose(): void;
}

function getAudioCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function createBreakableAudio(): BreakableAudio {
  let ctx: AudioContext | null = null;
  let noiseBuf: AudioBuffer | null = null;

  const ensureCtx = (): AudioContext | null => {
    if (ctx) {
      if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
      return ctx;
    }
    const Ctor = getAudioCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      const len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return ctx;
    } catch { return null; }
  };

  const playNoise = (c: AudioContext, freq: number, q: number, dur: number, gain: number, type: BiquadFilterType = 'bandpass') => {
    if (!noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, c.currentTime);
    filt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.001, gain), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur);
    src.connect(filt).connect(g).connect(c.destination);
    src.start();
    src.stop(c.currentTime + dur + 0.02);
  };

  const playTone = (c: AudioContext, f0: number, f1: number, dur: number, gain: number, wave: OscillatorType = 'triangle') => {
    const osc = c.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(f0, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.001, gain), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur);
    osc.connect(g).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  };

  const playImpact = (material: BreakableMaterial, severity: number) => {
    const c = ensureCtx();
    if (!c) return;
    const s = Math.max(0.2, Math.min(1, severity));
    if (material === 'glass') {
      playNoise(c, 4200, 1.8, 0.24, 0.14 * s, 'highpass');
      playTone(c, 2100 + Math.random() * 700, 900, 0.14, 0.06 * s, 'sine');
    } else if (material === 'metal') {
      playTone(c, 520 + Math.random() * 140, 260, 0.28, 0.1 * s, 'square');
      playNoise(c, 1600, 2.5, 0.14, 0.08 * s);
    } else if (material === 'wood') {
      playTone(c, 160 + Math.random() * 40, 62, 0.14, 0.16 * s, 'triangle');
      playNoise(c, 680, 1.1, 0.15, 0.12 * s);
    } else if (material === 'foliage') {
      playNoise(c, 1450, 0.8, 0.22, 0.1 * s);
      playTone(c, 120, 58, 0.11, 0.07 * s, 'sine');
    } else if (material === 'stone') {
      playTone(c, 118, 42, 0.2, 0.2 * s, 'triangle');
      playNoise(c, 420, 0.9, 0.22, 0.15 * s, 'lowpass');
    } else {
      playTone(c, 240, 90, 0.1, 0.1 * s, 'triangle');
      playNoise(c, 980, 1.2, 0.11, 0.09 * s);
    }
  };

  const playBlast = () => {
    const c = ensureCtx();
    if (!c) return;
    playTone(c, 115, 28, 0.45, 0.28, 'sawtooth');
    playNoise(c, 320, 0.6, 0.52, 0.26, 'lowpass');
    playNoise(c, 1800, 1.0, 0.28, 0.1, 'bandpass');
  };

  const playCollapse = () => {
    const c = ensureCtx();
    if (!c) return;
    playTone(c, 84, 22, 0.95, 0.3, 'sawtooth');
    playNoise(c, 240, 0.55, 1.15, 0.3, 'lowpass');
    playNoise(c, 920, 0.8, 0.65, 0.16, 'bandpass');
  };

  const playBlackout = () => {
    const c = ensureCtx();
    if (!c) return;
    playTone(c, 380, 48, 0.75, 0.16, 'sawtooth');
    playNoise(c, 2200, 2.0, 0.16, 0.12, 'highpass');
  };

  return {
    unlock: () => { ensureCtx(); },
    playImpact,
    playBlast,
    playCollapse,
    playBlackout,
    dispose: () => {
      if (ctx) { ctx.close().catch(() => {}); ctx = null; }
      noiseBuf = null;
    },
  };
}
