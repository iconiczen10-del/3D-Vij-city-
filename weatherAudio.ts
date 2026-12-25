// weatherAudio.ts — Procedural Web Audio thunder rumble synthesizer (zero external audio files)
export interface WeatherAudio {
  unlock(): void;
  playThunder(intensity?: number): void;
  dispose(): void;
}

function getAudioCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function createWeatherAudio(): WeatherAudio {
  let ctx: AudioContext | null = null;
  let noiseBuf: AudioBuffer | null = null;

  const ensureCtx = (): AudioContext | null => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const Ctor = getAudioCtor();
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      const len = Math.floor(ctx.sampleRate * 2.4);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let last = 0;
      // Brownian-leaning noise for deep realistic thunder rolling
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        data[i] = Math.max(-1, Math.min(1, last * 4.5 + white * 0.18));
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const playThunder = (intensity = 0.7) => {
    if (!ctx || ctx.state !== 'running' || !noiseBuf) return;
    const s = Math.max(0.25, Math.min(1, intensity));
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(190 + s * 140, now);
    filt.frequency.exponentialRampToValueAtTime(48, now + 2.2);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28 * s, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.11 * s, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 2.3);

    src.connect(filt).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + 2.35);
  };

  return {
    unlock: () => { ensureCtx(); },
    playThunder,
    dispose: () => {
      if (ctx) { ctx.close().catch(() => {}); ctx = null; }
      noiseBuf = null;
    },
  };
}
