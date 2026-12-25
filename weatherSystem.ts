// weatherSystem.ts — Deterministic temperate weather simulation (no snow), slow wetness, 7-day forecast, and SimGod override
import { DAYS_PER_SEASON, DAYS_PER_YEAR, SEASONS, WEEKDAYS, type SeasonName } from './calendarSystem';
import { DAY_DURATION_SECONDS } from './version';

export type WeatherCondition =
  | 'Clear'
  | 'Partly Cloudy'
  | 'Cloudy'
  | 'Fog'
  | 'Light Rain'
  | 'Heavy Rain'
  | 'Thunderstorm'
  | 'Hot Haze';

export const WEATHER_CONDITIONS: WeatherCondition[] = [
  'Clear',
  'Partly Cloudy',
  'Cloudy',
  'Fog',
  'Light Rain',
  'Heavy Rain',
  'Thunderstorm',
  'Hot Haze',
];

export interface WeatherForecastDay {
  dayOffset: number;
  totalDayIndex: number;
  weekday: string;
  season: SeasonName;
  dayOfSeason: number;
  condition: WeatherCondition;
  highC: number;
  lowC: number;
  rainChance: number;
}

export interface WeatherSnapshot {
  condition: WeatherCondition;
  mode: 'auto' | 'forced';
  forcedCondition: WeatherCondition | null;
  temperatureC: number;
  humidity: number;       // 0..100
  windKmh: number;        // 0..45
  cloudCover: number;     // 0..1
  rainIntensity: number;  // 0..1
  fogDensity: number;     // 0..1
  stormIntensity: number; // 0..1
  wetness: number;        // 0..1
  isRaining: boolean;
  forecast: WeatherForecastDay[];
}

export interface WeatherSystem {
  readonly state: WeatherSnapshot;
  update(timeSeconds: number, realDtSec: number, gameDtSec: number): void;
  snapToTime(timeSeconds: number): void;
  forceWeather(condition: WeatherCondition | null): void;
  getForecast(totalDayIndex: number): WeatherForecastDay[];
  setSeed(seed: number): void;
}

interface DailyWeatherRecord {
  dayIndex: number;
  season: SeasonName;
  condition: WeatherCondition;
  baseTempC: number;
  highC: number;
  lowC: number;
  humidityBase: number;
  windKmh: number;
  cloudTarget: number;
  rainTarget: number;
  fogMorning: number;
  stormTarget: number;
  rainStartHour: number;
  rainEndHour: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashDaySeed(seed: number, dayIndex: number, salt = 0): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ ((dayIndex + 1) * 2654435761), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ ((salt + 17) * 2246822519), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

interface SeasonWeights {
  tempMean: number;
  tempSwing: number;
  humidityBase: number;
  windBase: number;
  weights: Record<WeatherCondition, number>;
}

const SEASON_PROFILES: Record<SeasonName, SeasonWeights> = {
  Spring: {
    tempMean: 20, tempSwing: 4.5, humidityBase: 54, windBase: 13,
    weights: { Clear: 38, 'Partly Cloudy': 28, Cloudy: 12, Fog: 5, 'Light Rain': 12, 'Heavy Rain': 3, Thunderstorm: 2, 'Hot Haze': 0 },
  },
  Summer: {
    tempMean: 31, tempSwing: 5.5, humidityBase: 60, windBase: 9,
    weights: { Clear: 26, 'Partly Cloudy': 20, Cloudy: 6, Fog: 0, 'Light Rain': 5, 'Heavy Rain': 3, Thunderstorm: 12, 'Hot Haze': 28 },
  },
  Rainy: {
    tempMean: 23.5, tempSwing: 3.0, humidityBase: 82, windBase: 18,
    weights: { Clear: 4, 'Partly Cloudy': 12, Cloudy: 24, Fog: 6, 'Light Rain': 26, 'Heavy Rain': 18, Thunderstorm: 10, 'Hot Haze': 0 },
  },
  Winter: {
    tempMean: 11.5, tempSwing: 4.5, humidityBase: 68, windBase: 10,
    weights: { Clear: 28, 'Partly Cloudy': 22, Cloudy: 14, Fog: 28, 'Light Rain': 6, 'Heavy Rain': 2, Thunderstorm: 0, 'Hot Haze': 0 },
  },
};

function regimeGroup(c: WeatherCondition): 'dry' | 'cloud' | 'wet' {
  if (c === 'Light Rain' || c === 'Heavy Rain' || c === 'Thunderstorm') return 'wet';
  if (c === 'Cloudy' || c === 'Fog') return 'cloud';
  return 'dry';
}

function pickCondition(season: SeasonName, prev: WeatherCondition | null, rand: () => number): WeatherCondition {
  const base = SEASON_PROFILES[season].weights;
  const entries = WEATHER_CONDITIONS.map((c) => {
    let w = base[c];
    // Persistence: today depends on yesterday so transitions feel natural
    if (prev && w > 0) {
      if (c === prev) w *= 1.85;
      else if (regimeGroup(c) === regimeGroup(prev)) w *= 1.4;
      else if (regimeGroup(prev) === 'wet' && c === 'Clear') w *= 0.45;
      else if (regimeGroup(prev) === 'dry' && (c === 'Heavy Rain' || c === 'Thunderstorm')) w *= 0.55;
    }
    return { c, w };
  });
  const total = entries.reduce((s, e) => s + e.w, 0);
  let r = rand() * total;
  for (const e of entries) {
    r -= e.w;
    if (r <= 0) return e.c;
  }
  return entries[0].c;
}

function targetsForCondition(c: WeatherCondition, season: SeasonName, rand: () => number) {
  switch (c) {
    case 'Clear':
      return { cloud: 0.06 + rand() * 0.14, rain: 0, storm: 0, fog: season === 'Winter' ? 0.14 : 0.02, humOff: -10, windOff: -2, tempOff: 1.4, rStart: 12, rEnd: 12 };
    case 'Partly Cloudy':
      return { cloud: 0.34 + rand() * 0.18, rain: 0, storm: 0, fog: season === 'Winter' ? 0.18 : 0.04, humOff: 0, windOff: 1, tempOff: 0.2, rStart: 12, rEnd: 12 };
    case 'Cloudy':
      return { cloud: 0.72 + rand() * 0.16, rain: 0, storm: 0, fog: 0.14, humOff: 10, windOff: 4, tempOff: -1.6, rStart: 12, rEnd: 12 };
    case 'Hot Haze':
      return { cloud: 0.16 + rand() * 0.18, rain: 0, storm: 0, fog: 0.38, humOff: 8, windOff: -4, tempOff: 3.4, rStart: 12, rEnd: 12 };
    case 'Fog':
      return { cloud: 0.45 + rand() * 0.2, rain: 0, storm: 0, fog: season === 'Winter' ? 0.88 : 0.68, humOff: 22, windOff: -6, tempOff: -2.2, rStart: 12, rEnd: 12 };
    case 'Light Rain': {
      const s = 6 + rand() * 10;
      return { cloud: 0.82 + rand() * 0.12, rain: 0.36 + rand() * 0.18, storm: 0, fog: 0.24, humOff: 22, windOff: 5, tempOff: -2.4, rStart: s, rEnd: Math.min(23.5, s + 5 + rand() * 6) };
    }
    case 'Heavy Rain': {
      const s = 4 + rand() * 11;
      return { cloud: 0.94 + rand() * 0.06, rain: 0.72 + rand() * 0.2, storm: 0.12, fog: 0.38, humOff: 28, windOff: 10, tempOff: -3.2, rStart: s, rEnd: Math.min(24, s + 6 + rand() * 7) };
    }
    case 'Thunderstorm': {
      const s = season === 'Summer' ? 12 + rand() * 6 : 8 + rand() * 10;
      return { cloud: 0.98, rain: 0.84 + rand() * 0.16, storm: 0.75 + rand() * 0.25, fog: 0.42, humOff: 30, windOff: 16, tempOff: -3.8, rStart: s, rEnd: Math.min(24, s + 4 + rand() * 4.5) };
    }
  }
}

export function createWeatherSystem(initialSeed: number): WeatherSystem {
  let seed = initialSeed;
  let dayCache: DailyWeatherRecord[] = [];
  let forcedCondition: WeatherCondition | null = null;
  let forecastCacheKey = '';
  let forecastCache: WeatherForecastDay[] = [];

  const ensureDay = (dayIndex: number): DailyWeatherRecord => {
    const target = Math.max(0, Math.floor(dayIndex));
    if (dayCache[target]) return dayCache[target];

    let start = dayCache.length;
    for (let d = start; d <= target; d++) {
      const dayOfYear = d % DAYS_PER_YEAR;
      const seasonIdx = Math.floor(dayOfYear / DAYS_PER_SEASON);
      const season = SEASONS[seasonIdx];
      const prof = SEASON_PROFILES[season];
      const prev = d > 0 ? dayCache[d - 1] : null;
      const rand = mulberry32(hashDaySeed(seed, d, 11));

      // First day of Spring starts crisp and clear so the town welcomes the player warmly
      const condition = d === 0 ? 'Clear' : pickCondition(season, prev?.condition ?? null, rand);
      const t = targetsForCondition(condition, season, rand);
      const prevAnomaly = prev ? prev.baseTempC - SEASON_PROFILES[prev.season].tempMean : 0;
      const rawTemp = prof.tempMean + prevAnomaly * 0.55 + (rand() - 0.5) * 4.0 + t.tempOff;
      const baseTempC = clamp(rawTemp, season === 'Winter' ? 5.5 : 13, season === 'Summer' ? 38 : 30);
      const highC = Math.round(baseTempC + prof.tempSwing * 0.72);
      const lowC = Math.round(baseTempC - prof.tempSwing * 0.65);

      dayCache[d] = {
        dayIndex: d,
        season,
        condition,
        baseTempC,
        highC,
        lowC,
        humidityBase: clamp(prof.humidityBase + t.humOff + (rand() - 0.5) * 8, 28, 98),
        windKmh: clamp(prof.windBase + t.windOff + (rand() - 0.5) * 5, 2, 42),
        cloudTarget: t.cloud,
        rainTarget: t.rain,
        fogMorning: t.fog,
        stormTarget: t.storm,
        rainStartHour: t.rStart,
        rainEndHour: t.rEnd,
      };
    }
    return dayCache[target];
  };

  const state: WeatherSnapshot = {
    condition: 'Clear',
    mode: 'auto',
    forcedCondition: null,
    temperatureC: 17,
    humidity: 54,
    windKmh: 10,
    cloudCover: 0.12,
    rainIntensity: 0,
    fogDensity: 0.02,
    stormIntensity: 0,
    wetness: 0,
    isRaining: false,
    forecast: [],
  };

  const computeInstantTarget = (timeSeconds: number) => {
    const safeSec = Math.max(0, timeSeconds);
    const dayIndex = Math.floor(safeSec / DAY_DURATION_SECONDS);
    const hour = (((safeSec / DAY_DURATION_SECONDS) % 1) + 1) % 1 * 24;
    const today = ensureDay(dayIndex);
    const tomorrow = ensureDay(dayIndex + 1);
    const yesterday = ensureDay(Math.max(0, dayIndex - 1));

    // Diurnal temperature curve: coolest near 05:00, warmest near 15:00
    const diurnal = Math.sin(((hour - 9) / 24) * Math.PI * 2);
    const swing = SEASON_PROFILES[today.season].tempSwing;

    if (forcedCondition) {
      const fRand = mulberry32(hashDaySeed(seed, dayIndex, 99 + forcedCondition.length));
      const ft = targetsForCondition(forcedCondition, today.season, fRand);
      const tempC = clamp(SEASON_PROFILES[today.season].tempMean + ft.tempOff + diurnal * swing * 0.65, 5, 40);
      return {
        dayIndex,
        condition: forcedCondition,
        temperatureC: tempC,
        humidity: clamp(SEASON_PROFILES[today.season].humidityBase + ft.humOff - diurnal * 8, 25, 98),
        windKmh: clamp(SEASON_PROFILES[today.season].windBase + ft.windOff, 2, 44),
        cloudCover: ft.cloud,
        rainIntensity: ft.rain,
        stormIntensity: ft.storm,
        fogDensity: ft.fog * (forcedCondition === 'Fog' ? 1 : forcedCondition === 'Hot Haze' ? 0.8 : 0.7),
      };
    }

    // Smooth cross-day blend near midnight so days never snap abruptly
    const dayBlend = hour > 20 ? (hour - 20) / 8 : hour < 4 ? 0.5 + hour / 8 : 1;
    const baseCloud = hour > 20 ? today.cloudTarget * (1 - dayBlend) + tomorrow.cloudTarget * dayBlend
      : hour < 4 ? yesterday.cloudTarget * (1 - dayBlend) + today.cloudTarget * dayBlend
      : today.cloudTarget;
    const baseWind = hour > 20 ? today.windKmh * (1 - dayBlend) + tomorrow.windKmh * dayBlend
      : hour < 4 ? yesterday.windKmh * (1 - dayBlend) + today.windKmh * dayBlend
      : today.windKmh;

    // Rain envelope with clouds building 2.5 game hours before rain starts!
    let rainFactor = 0;
    let preCloudBuild = 0;
    if (today.rainTarget > 0) {
      if (hour >= today.rainStartHour - 2.5 && hour < today.rainStartHour) {
        preCloudBuild = (hour - (today.rainStartHour - 2.5)) / 2.5;
      }
      if (hour >= today.rainStartHour && hour <= today.rainEndHour) {
        const fadeIn = clamp((hour - today.rainStartHour) / 0.85, 0, 1);
        const fadeOut = clamp((today.rainEndHour - hour) / 1.0, 0, 1);
        rainFactor = Math.min(fadeIn, fadeOut);
      }
    }
    const tomorrowEarlyBuild = tomorrow.rainTarget > 0 && hour > 21.5 ? (hour - 21.5) / 2.5 : 0;

    const rainIntensity = today.rainTarget * rainFactor;
    const stormIntensity = today.stormTarget * rainFactor;
    const cloudCover = clamp(Math.max(baseCloud, preCloudBuild * 0.82, tomorrowEarlyBuild * 0.7), 0.04, 1);

    // Morning fog peaks 05:00-08:30 (especially Winter) and clears by midday
    const morningBell = Math.exp(-Math.pow((hour - 6.6) / 2.35, 2));
    const summerHazeBell = today.condition === 'Hot Haze' ? Math.exp(-Math.pow((hour - 14.5) / 5.5, 2)) * 0.75 + 0.25 : 0;
    const rainMist = rainIntensity * 0.42;
    const fogDensity = clamp(Math.max(today.fogMorning * morningBell, summerHazeBell * today.fogMorning, rainMist), 0, 1);

    const tempC = clamp(today.baseTempC + diurnal * swing * (1 - cloudCover * 0.42) - rainIntensity * 2.1, 4.5, 41);
    const humidity = clamp(today.humidityBase - diurnal * 10 + rainIntensity * 16 + morningBell * 10, 24, 99);
    const windKmh = clamp(baseWind + rainIntensity * 6 + stormIntensity * 9, 2, 45);

    let condition: WeatherCondition = today.condition;
    if (rainIntensity > 0.08) {
      if (stormIntensity > 0.45) condition = 'Thunderstorm';
      else if (rainIntensity > 0.56) condition = 'Heavy Rain';
      else condition = 'Light Rain';
    } else if (today.rainTarget > 0) {
      condition = cloudCover > 0.65 ? 'Cloudy' : 'Partly Cloudy';
    } else if (today.condition === 'Fog' && fogDensity < 0.22) {
      condition = cloudCover > 0.5 ? 'Partly Cloudy' : 'Clear';
    }

    return { dayIndex, condition, temperatureC: tempC, humidity, windKmh, cloudCover, rainIntensity, stormIntensity, fogDensity };
  };

  const getForecast = (totalDayIndex: number): WeatherForecastDay[] => {
    const key = `${seed}:${totalDayIndex}`;
    if (forecastCacheKey === key) return forecastCache;
    forecastCacheKey = key;
    const out: WeatherForecastDay[] = [];
    for (let off = 0; off < 7; off++) {
      const idx = totalDayIndex + off;
      const rec = ensureDay(idx);
      const dayOfYear = idx % DAYS_PER_YEAR;
      const dayOfSeason = (dayOfYear % DAYS_PER_SEASON) + 1;
      const season = SEASONS[Math.floor(dayOfYear / DAYS_PER_SEASON)];
      const rand = mulberry32(hashDaySeed(seed, totalDayIndex, 300 + off));

      // Day 0 matches current forecast closely; days 1..6 occasionally make realistic mistakes
      let predCond: WeatherCondition = rec.condition;
      let tempErr = 0;
      if (off > 0) {
        const errChance = 0.08 + off * 0.055; // ~13% day +1, ~41% day +6
        if (rand() < errChance) {
          const alts: WeatherCondition[] = season === 'Winter'
            ? ['Clear', 'Partly Cloudy', 'Fog', 'Cloudy']
            : season === 'Summer'
              ? ['Clear', 'Hot Haze', 'Partly Cloudy', 'Thunderstorm']
              : season === 'Rainy'
                ? ['Cloudy', 'Light Rain', 'Heavy Rain', 'Partly Cloudy']
                : ['Clear', 'Partly Cloudy', 'Cloudy', 'Light Rain'];
          predCond = alts[Math.floor(rand() * alts.length)];
        }
        tempErr = Math.round((rand() - 0.5) * (1.5 + off * 0.65));
      }
      const baseRainChance = predCond === 'Thunderstorm' ? 85
        : predCond === 'Heavy Rain' ? 80
        : predCond === 'Light Rain' ? 60
        : predCond === 'Cloudy' ? 30
        : predCond === 'Fog' ? 15
        : predCond === 'Partly Cloudy' ? 12 : 5;

      out.push({
        dayOffset: off,
        totalDayIndex: idx,
        weekday: WEEKDAYS[idx % 7],
        season,
        dayOfSeason,
        condition: predCond,
        highC: rec.highC + tempErr,
        lowC: rec.lowC + tempErr,
        rainChance: clamp(baseRainChance + Math.round((rand() - 0.5) * 14), 0, 95),
      });
    }
    forecastCache = out;
    return out;
  };

  const snapToTime = (timeSeconds: number) => {
    const tgt = computeInstantTarget(timeSeconds);
    state.condition = tgt.condition;
    state.mode = forcedCondition ? 'forced' : 'auto';
    state.forcedCondition = forcedCondition;
    state.temperatureC = tgt.temperatureC;
    state.humidity = tgt.humidity;
    state.windKmh = tgt.windKmh;
    state.cloudCover = tgt.cloudCover;
    state.rainIntensity = tgt.rainIntensity;
    state.stormIntensity = tgt.stormIntensity;
    state.fogDensity = tgt.fogDensity;
    state.wetness = tgt.rainIntensity > 0.1 ? clamp(tgt.rainIntensity * 0.85, 0, 1) : 0;
    state.isRaining = state.rainIntensity >= 0.18;
    state.forecast = getForecast(tgt.dayIndex);
  };

  const update = (timeSeconds: number, realDtSec: number, gameDtSec: number) => {
    const tgt = computeInstantTarget(timeSeconds);
    // Smooth transitions so neither natural weather nor SimGod overrides snap violently
    const k = 1 - Math.exp(-Math.max(0.016, realDtSec) * (forcedCondition ? 1.8 : 0.85));
    state.condition = tgt.condition;
    state.mode = forcedCondition ? 'forced' : 'auto';
    state.forcedCondition = forcedCondition;
    state.temperatureC += (tgt.temperatureC - state.temperatureC) * k;
    state.humidity += (tgt.humidity - state.humidity) * k;
    state.windKmh += (tgt.windKmh - state.windKmh) * k;
    state.cloudCover += (tgt.cloudCover - state.cloudCover) * k;
    state.rainIntensity += (tgt.rainIntensity - state.rainIntensity) * k;
    state.stormIntensity += (tgt.stormIntensity - state.stormIntensity) * k;
    state.fogDensity += (tgt.fogDensity - state.fogDensity) * k;
    state.isRaining = state.rainIntensity >= 0.18;

    // Puddles & wet roads soak quickly during rain, dry slowly over several game hours
    const effGameHours = Math.max(realDtSec * 0.08, Math.max(0, gameDtSec) / (DAY_DURATION_SECONDS / 24));
    if (state.rainIntensity > 0.08) {
      state.wetness = clamp(state.wetness + effGameHours * (0.45 + state.rainIntensity * 1.15), 0, 1);
    } else {
      const dryRate = (0.08 + Math.max(0, state.temperatureC - 8) * 0.006 + state.windKmh * 0.004) * (1 - state.cloudCover * 0.45);
      state.wetness = clamp(state.wetness - effGameHours * dryRate, 0, 1);
    }
    state.forecast = getForecast(tgt.dayIndex);
  };

  snapToTime(0);

  return {
    state,
    update,
    snapToTime,
    forceWeather: (condition: WeatherCondition | null) => {
      forcedCondition = condition;
      forecastCacheKey = '';
    },
    getForecast,
    setSeed: (nextSeed: number) => {
      seed = nextSeed;
      dayCache = [];
      forecastCacheKey = '';
      forcedCondition = null;
    },
  };
}
