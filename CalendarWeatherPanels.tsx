// CalendarWeatherPanels.tsx — Compact Calendar panel (10-day season + moon phases) and Weather/Forecast/SimGod panel
import React from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Droplets, Moon, Sun, Sunrise, Sunset, Wind } from 'lucide-react';
import { formatHourHHMM, getSeasonCalendarDays, type CalendarSnapshot } from './calendarSystem';
import { WEATHER_CONDITIONS, type WeatherCondition, type WeatherSnapshot } from './weatherSystem';

export function WeatherGlyph({ condition, className = 'h-3.5 w-3.5' }: { condition: WeatherCondition; className?: string }) {
  switch (condition) {
    case 'Clear': return <Sun className={`${className} text-[#f3d17a]`} />;
    case 'Partly Cloudy': return <CloudSun className={`${className} text-[#d8e0e8]`} />;
    case 'Cloudy': return <Cloud className={`${className} text-[#b7c3cf]`} />;
    case 'Fog': return <CloudFog className={`${className} text-[#c2cbd4]`} />;
    case 'Hot Haze': return <Sun className={`${className} text-[#f0a868]`} />;
    case 'Light Rain': return <CloudRain className={`${className} text-[#8cc4f0]`} />;
    case 'Heavy Rain': return <CloudRain className={`${className} text-[#5aa6e8]`} />;
    case 'Thunderstorm': return <CloudLightning className={`${className} text-[#f5d05a]`} />;
  }
}

function MoonBadge({ illumination, name }: { illumination: number; name: string }) {
  // Clean CSS circle indicator representing lunar illumination without extra images
  const shade = Math.round((1 - illumination) * 100);
  return (
    <span
      title={name}
      className="inline-block h-2.5 w-2.5 rounded-full border border-white/35"
      style={{
        background: `linear-gradient(90deg, #1b2430 ${shade}%, #ece6c8 ${shade}%)`,
      }}
    />
  );
}

export const CalendarPanel: React.FC<{ date: CalendarSnapshot }> = ({ date }) => {
  const days = getSeasonCalendarDays(date);
  return (
    <div className="w-[290px] rounded-lg border border-white/15 bg-[#12181d]/94 p-3 text-xs text-[#f2eee4] shadow-xl">
      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
        <div>
          <div className="font-semibold text-[#e6c478]">{date.season} · Year {date.year}</div>
          <div className="text-[11px] text-white/65">{date.weekday}, Day {date.dayOfSeason} of 10{date.isSunday ? ' · Holiday' : ''}</div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-white/80">
          <Moon className="h-3.5 w-3.5 text-[#d7e2f2]" />
          <span>{date.moon.name}</span>
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-5 gap-1">
        {days.map((d) => (
          <div
            key={d.dayOfSeason}
            className={`flex flex-col items-center rounded border px-1 py-1.5 text-center ${
              d.isToday
                ? 'border-[#e6c478] bg-[#e6c478]/20 text-[#f9e7b6]'
                : d.isSunday
                  ? 'border-[#d47b6a]/35 bg-[#331e1b]/55 text-[#f0c7be]'
                  : 'border-white/10 bg-black/25 text-white/80'
            }`}
          >
            <span className="text-[10px] font-medium opacity-75">{d.weekday}</span>
            <span className="font-mono text-xs font-semibold tabular-nums">{d.dayOfSeason}</span>
            <div className="mt-1">
              <MoonBadge illumination={d.moon.illumination} name={d.moon.name} />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between rounded border border-white/10 bg-black/25 px-2.5 py-1.5 text-[11px] text-white/80">
        <span className="flex items-center gap-1">
          <Sunrise className="h-3.5 w-3.5 text-[#f0b975]" />
          <span className="font-mono tabular-nums">{formatHourHHMM(date.solar.sunriseHour)}</span>
        </span>
        <span className="text-white/55 tabular-nums">{date.solar.dayLengthHours.toFixed(1)}h day</span>
        <span className="flex items-center gap-1">
          <Sunset className="h-3.5 w-3.5 text-[#e68a63]" />
          <span className="font-mono tabular-nums">{formatHourHHMM(date.solar.sunsetHour)}</span>
        </span>
      </div>
      <div className="mt-1.5 text-[10px] text-white/55">
        School, offices & bank close on Sundays.
      </div>
    </div>
  );
};

interface WeatherPanelProps {
  weather: WeatherSnapshot;
  onForceWeather(c: WeatherCondition | null): void;
}

export const WeatherPanel: React.FC<WeatherPanelProps> = ({ weather, onForceWeather }) => {
  return (
    <div className="w-[300px] max-h-[68vh] overflow-y-auto rounded-lg border border-white/15 bg-[#12181d]/94 p-3 text-xs text-[#f2eee4] shadow-xl">
      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <WeatherGlyph condition={weather.condition} className="h-5 w-5" />
          <div>
            <div className="font-semibold">{weather.condition}</div>
            <div className="text-[10px] text-white/60">{weather.mode === 'forced' ? 'SimGod override' : 'Automatic weather'}</div>
          </div>
        </div>
        <div className="font-mono text-base font-semibold tabular-nums text-[#e6c478]">
          {Math.round(weather.temperatureC)}°C
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-3 gap-1.5 text-[11px]">
        <div className="flex items-center gap-1 rounded bg-black/25 px-2 py-1">
          <Droplets className="h-3 w-3 text-[#7cb9e8]" />
          <span className="font-mono tabular-nums">{Math.round(weather.humidity)}%</span>
        </div>
        <div className="flex items-center gap-1 rounded bg-black/25 px-2 py-1">
          <Wind className="h-3 w-3 text-[#b8c7d4]" />
          <span className="font-mono tabular-nums">{Math.round(weather.windKmh)}km/h</span>
        </div>
        <div className="flex items-center gap-1 rounded bg-black/25 px-2 py-1">
          <Cloud className="h-3 w-3 text-[#c8d1da]" />
          <span className="font-mono tabular-nums">{Math.round(weather.cloudCover * 100)}%</span>
        </div>
      </div>

      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-white/55">7-day forecast</div>
        <div className="flex flex-col gap-1">
          {weather.forecast.map((f) => (
            <div key={f.dayOffset} className="flex items-center justify-between rounded bg-black/22 px-2 py-1 text-[11px]">
              <span className="w-16 font-medium text-white/85">
                {f.dayOffset === 0 ? 'Today' : `${f.weekday} ${f.dayOfSeason}`}
              </span>
              <span className="flex items-center gap-1 text-white/80">
                <WeatherGlyph condition={f.condition} className="h-3 w-3" />
                <span className="truncate max-w-[78px]">{f.condition}</span>
              </span>
              <span className="font-mono text-[10px] text-[#8cc4f0] tabular-nums w-8 text-right">{f.rainChance}%</span>
              <span className="font-mono text-[10px] tabular-nums w-12 text-right">
                {f.highC}°/{f.lowC}°
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-white/55">SimGod weather</div>
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => onForceWeather(null)}
            className={`rounded border px-1.5 py-1 text-[10px] font-semibold transition-colors ${
              weather.mode === 'auto'
                ? 'border-[#e6c478] bg-[#e6c478] text-[#171b1f]'
                : 'border-white/15 bg-black/30 text-white/75 hover:text-white'
            }`}
          >
            Auto
          </button>
          {WEATHER_CONDITIONS.map((cond) => (
            <button
              key={cond}
              type="button"
              onClick={() => onForceWeather(cond)}
              className={`rounded border px-1 py-1 text-[10px] font-medium truncate transition-colors ${
                weather.mode === 'forced' && weather.forcedCondition === cond
                  ? 'border-[#e6c478] bg-[#e6c478] text-[#171b1f]'
                  : 'border-white/15 bg-black/30 text-white/75 hover:text-white'
              }`}
              title={cond}
            >
              {cond.replace('Partly ', 'Pt. ')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
