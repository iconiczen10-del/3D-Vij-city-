// townAudio.ts — Procedural Web Audio soundscape: surface footsteps, birds, crickets, wind, muffled/roof rain, thunder, crowd murmur, shop bell, passing vehicles, doors
import type { NearestVehicleInfo } from './trafficSystem';
import type { WeatherSnapshot } from './weatherSystem';

export interface AudioSettings {
  muted: boolean;
  master: number;   // 0..1
  ambience: number; // 0..1
  weather: number;  // 0..1
  sfx: number;      // 0..1
}

export interface TownAudioUpdateParams {
  insideBuilding: boolean;
  topFloor: boolean;
  hour: number;
  nightFactor: number;
  weather: WeatherSnapshot;
  nearbyNpcCount: number;
  nearestNpcDist: number;
  nearestVehicle: NearestVehicleInfo | null;
}

export interface TownAudio {
  unlock(): void;
  getSettings(): AudioSettings;
  setSettings(partial: Partial<AudioSettings>): void;
  playFootstep(surface: 'road' | 'grass' | 'indoor'): void;
  playDoor(open: boolean, dist?: number): void;
  playShopBell(): void;
  playThunder(intensity?: number): void;
  update(dt: number, params: TownAudioUpdateParams): void;
  dispose(): void;
}

const STORAGE_KEY = 'vij-town-audio-v1';

function loadSettings(): AudioSettings {
  const defaults: AudioSettings = { muted: false, master: 0.75, ambience: 0.7, weather: 0.8, sfx: 0.8 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: Boolean(p.muted),
      master: clamp01(p.master ?? defaults.master),
      ambience: clamp01(p.ambience ?? defaults.ambience),
      weather: clamp01(p.weather ?? defaults.weather),
      sfx: clamp01(p.sfx ?? defaults.sfx),
    };
  } catch {
    return defaults;
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function distGain(dist: number, falloff = 0.14): number {
  return 1 / (1 + Math.max(0, dist) * falloff);
}

export function createTownAudio(): TownAudio {
  let settings: AudioSettings = loadSettings();
  let ctx: AudioContext | null = null;
  let noiseBuf: AudioBuffer | null = null;

  let masterGain: GainNode | null = null;
  let ambienceGain: GainNode | null = null;
  let weatherBus: GainNode | null = null;
  let sfxBus: GainNode | null = null;

  let rainGain: GainNode | null = null;
  let rainFilter: BiquadFilterNode | null = null;
  let windGain: GainNode | null = null;
  let windFilter: BiquadFilterNode | null = null;
  let crowdGain: GainNode | null = null;
  let vehGain: GainNode | null = null;
  let vehOsc: OscillatorNode | null = null;

  let birdTimer = 1.8;
  let cricketTimer = 0.9;

  const applyBusGains = () => {
    if (!ctx || !masterGain || !ambienceGain || !weatherBus || !sfxBus) return;
    const t = ctx.currentTime;
    masterGain.gain.setTargetAtTime(settings.muted ? 0 : settings.master, t, 0.05);
    ambienceGain.gain.setTargetAtTime(settings.ambience, t, 0.05);
    weatherBus.gain.setTargetAtTime(settings.weather, t, 0.05);
    sfxBus.gain.setTargetAtTime(settings.sfx, t, 0.05);
  };

  const ensureContext = () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      const sr = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, sr * 2, sr);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < data.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.92 * b0 + w * 0.08;
        data[i] = w * 0.55 + b0 * 0.75;
      }

      masterGain = ctx.createGain();
      ambienceGain = ctx.createGain();
      weatherBus = ctx.createGain();
      sfxBus = ctx.createGain();
      ambienceGain.connect(masterGain);
      weatherBus.connect(masterGain);
      sfxBus.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Rain bed
      const rSrc = ctx.createBufferSource();
      rSrc.buffer = noiseBuf;
      rSrc.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1800;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(weatherBus);
      rSrc.start();

      // Wind bed
      const wSrc = ctx.createBufferSource();
      wSrc.buffer = noiseBuf;
      wSrc.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      wSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(weatherBus);
      wSrc.start();

      // Crowd murmur bed
      const cSrc = ctx.createBufferSource();
      cSrc.buffer = noiseBuf;
      cSrc.loop = true;
      const cFilter = ctx.createBiquadFilter();
      cFilter.type = 'bandpass';
      cFilter.frequency.value = 520;
      cFilter.Q.value = 1.1;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0;
      cSrc.connect(cFilter);
      cFilter.connect(crowdGain);
      crowdGain.connect(ambienceGain);
      cSrc.start();

      // Passing vehicle hum
      vehOsc = ctx.createOscillator();
      vehOsc.type = 'sawtooth';
      vehOsc.frequency.value = 62;
      const vFilter = ctx.createBiquadFilter();
      vFilter.type = 'lowpass';
      vFilter.frequency.value = 190;
      vehGain = ctx.createGain();
      vehGain.gain.value = 0;
      vehOsc.connect(vFilter);
      vFilter.connect(vehGain);
      vehGain.connect(ambienceGain);
      vehOsc.start();

      applyBusGains();
    } catch {
      ctx = null;
    }
  };

  const playBirdChirp = (atten: number) => {
    if (!ctx || !ambienceGain || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const f0 = 2100 + Math.random() * 1400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * (1.28 + Math.random() * 0.25), t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.032 * atten, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(g);
    g.connect(ambienceGain);
    osc.start(t);
    osc.stop(t + 0.21);
  };

  const playCricketChirp = (atten: number) => {
    if (!ctx || !ambienceGain || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4150 + Math.random() * 450, t);
    g.gain.setValueAtTime(0.0001, t);
    for (let i = 0; i < 3; i++) {
      const st = t + i * 0.075;
      g.gain.linearRampToValueAtTime(0.016 * atten, st + 0.015);
      g.gain.linearRampToValueAtTime(0.0001, st + 0.06);
    }
    osc.connect(g);
    g.connect(ambienceGain);
    osc.start(t);
    osc.stop(t + 0.26);
  };

  return {
    unlock: () => ensureContext(),
    getSettings: () => ({ ...settings }),
    setSettings: (partial) => {
      settings = {
        muted: partial.muted !== undefined ? Boolean(partial.muted) : settings.muted,
        master: partial.master !== undefined ? clamp01(partial.master) : settings.master,
        ambience: partial.ambience !== undefined ? clamp01(partial.ambience) : settings.ambience,
        weather: partial.weather !== undefined ? clamp01(partial.weather) : settings.weather,
        sfx: partial.sfx !== undefined ? clamp01(partial.sfx) : settings.sfx,
      };
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
      applyBusGains();
    },
    playFootstep: (surface) => {
      if (!ctx || !noiseBuf || !sfxBus || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      if (surface === 'grass') {
        filter.type = 'bandpass';
        filter.frequency.value = 950 + Math.random() * 350;
        filter.Q.value = 0.85;
        g.gain.setValueAtTime(0.065, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      } else if (surface === 'indoor') {
        filter.type = 'lowpass';
        filter.frequency.value = 420 + Math.random() * 140;
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      } else {
        filter.type = 'bandpass';
        filter.frequency.value = 1450 + Math.random() * 300;
        filter.Q.value = 1.1;
        g.gain.setValueAtTime(0.085, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      }
      src.connect(filter);
      filter.connect(g);
      g.connect(sfxBus);
      src.start(t, Math.random() * 1.2, 0.13);
    },
    playDoor: (open, dist = 0) => {
      if (!ctx || !sfxBus || ctx.state !== 'running') return;
      const att = distGain(dist, 0.22);
      if (att < 0.08) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(open ? 160 : 195, t);
      osc.frequency.exponentialRampToValueAtTime(open ? 245 : 105, t + 0.18);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13 * att, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t);
      osc.stop(t + 0.24);
    },
    playShopBell: () => {
      if (!ctx || !sfxBus || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const freqs = [1568, 2093];
      freqs.forEach((f, idx) => {
        if (!ctx || !sfxBus) return;
        const st = t + idx * 0.095;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.11, st + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.65);
        osc.connect(g);
        g.connect(sfxBus);
        osc.start(st);
        osc.stop(st + 0.68);
      });
    },
    playThunder: (intensity = 0.8) => {
      if (!ctx || !noiseBuf || !weatherBus || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, t);
      filter.frequency.exponentialRampToValueAtTime(58, t + 2.8);
      const g = ctx.createGain();
      const peak = Math.min(0.65, 0.28 + intensity * 0.34);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      src.connect(filter);
      filter.connect(g);
      g.connect(weatherBus);
      src.start(t);
      src.stop(t + 3.3);
    },
    update: (dt, params) => {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const muffle = params.insideBuilding ? (params.topFloor ? 0.68 : 0.36) : 1.0;

      // Rain bed: louder/brighter outdoors or on top floor under roof, muffled indoors
      if (rainGain && rainFilter) {
        const r = params.weather.rainIntensity;
        rainGain.gain.setTargetAtTime(r * (params.insideBuilding && params.topFloor ? 0.24 : 0.21) * muffle, t, 0.18);
        rainFilter.frequency.setTargetAtTime(
          params.insideBuilding ? (params.topFloor ? 1200 : 520) : 1800 + r * 1400,
          t, 0.2,
        );
      }

      // Wind bed
      if (windGain && windFilter) {
        const wf = Math.min(1, params.weather.windKmh / 40);
        windGain.gain.setTargetAtTime((0.02 + wf * 0.16) * muffle, t, 0.25);
        windFilter.frequency.setTargetAtTime(240 + wf * 420, t, 0.3);
      }

      // Crowd murmur scaled by nearby outdoor citizens & distance
      if (crowdGain) {
        const crowdAtt = params.insideBuilding ? 0.25 : 1.0;
        const level = Math.min(1, params.nearbyNpcCount / 5) * distGain(params.nearestNpcDist, 0.12);
        crowdGain.gain.setTargetAtTime(level * 0.09 * crowdAtt, t, 0.25);
      }

      // Passing vehicle hum
      if (vehGain && vehOsc) {
        const nv = params.nearestVehicle;
        if (nv && nv.speed > 0.3 && nv.dist < 32) {
          const att = distGain(nv.dist, 0.16) * (params.insideBuilding ? 0.35 : 1.0);
          vehGain.gain.setTargetAtTime(att * (nv.isBus ? 0.095 : 0.055), t, 0.12);
          vehOsc.frequency.setTargetAtTime((nv.isBus ? 50 : 72) + nv.speed * 4.2, t, 0.14);
        } else {
          vehGain.gain.setTargetAtTime(0, t, 0.2);
        }
      }

      // Morning birds (Dawn/Morning, quiet during heavy rain)
      if (params.hour >= 5.5 && params.hour <= 11.5 && params.weather.rainIntensity < 0.4) {
        birdTimer -= dt;
        if (birdTimer <= 0) {
          birdTimer = 1.6 + Math.random() * 3.8;
          playBirdChirp(params.insideBuilding ? 0.3 : 1.0);
        }
      }

      // Night crickets (Dusk/Night, quiet during heavy rain)
      if (params.nightFactor > 0.45 && params.weather.rainIntensity < 0.45) {
        cricketTimer -= dt;
        if (cricketTimer <= 0) {
          cricketTimer = 0.8 + Math.random() * 1.9;
          playCricketChirp(params.insideBuilding ? 0.25 : 1.0);
        }
      }
    },
    dispose: () => {
      try { vehOsc?.stop(); } catch { /* ignore */ }
      try { ctx?.close(); } catch { /* ignore */ }
      ctx = null;
    },
  };
}
