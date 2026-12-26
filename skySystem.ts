// skySystem.ts — Dynamic GLSL sky dome with seasonal solar arc, moon phase disc/brightness, weather haze, fog, and lightning
import * as THREE from 'three';
import type { SolarInfo, MoonInfo, SeasonName } from './calendarSystem';

export interface SkyWeatherInput {
  cloudCover: number;
  rainIntensity: number;
  fogDensity: number;
  season: SeasonName;
  lightningFlash: number;
}

export interface SkySystem {
  sunLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  moonLight: THREE.DirectionalLight;
  nightFactor: number;
  phase: string;
  update(
    timeOfDay01: number,
    solar?: SolarInfo,
    moon?: MoonInfo,
    weather?: SkyWeatherInput,
    focusX?: number,
    focusZ?: number,
  ): boolean;
  setShadowQuality(enabled: boolean, size: number): void;
  dispose(): void;
}

const SKY_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform float uNight;
  uniform float uCloud;
  uniform float uMoonIllum;
  uniform float uFlash;
  varying vec3 vDir;

  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
  }

  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));

    float sunVis = (1.0 - uNight * 0.9) * (1.0 - uCloud * 0.72);
    float sunAmt = max(dot(vDir, normalize(uSunDir)), 0.0);
    col += vec3(1.0, 0.78, 0.48) * pow(sunAmt, 14.0) * sunVis * 0.52;
    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9982, 0.9994, sunAmt) * (1.0 - uNight) * (1.0 - uCloud * 0.88) * 1.4;

    // Moon disc brightness scales with moon phase illumination
    float moonVis = uNight * (1.0 - uCloud * 0.75) * (0.25 + uMoonIllum * 0.9);
    float moonAmt = max(dot(vDir, normalize(uMoonDir)), 0.0);
    col += vec3(0.75, 0.84, 1.0) * smoothstep(0.9985, 0.9995, moonAmt) * moonVis * 1.15;
    col += vec3(0.45, 0.58, 0.82) * pow(moonAmt, 24.0) * moonVis * 0.28;

    float starVis = uNight * (1.0 - uCloud * 0.92);
    if (starVis > 0.05 && vDir.y > 0.08) {
      vec3 cell = floor(vDir * 170.0);
      float s = hash3(cell);
      if (s > 0.9945) col += vec3(0.85, 0.9, 1.0) * starVis * (s - 0.9945) * 150.0 * smoothstep(0.08, 0.35, vDir.y);
    }

    col += vec3(0.72, 0.8, 0.95) * uFlash * 0.55;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const DEFAULT_SOLAR: SolarInfo = { sunriseHour: 6, sunsetHour: 18, dayLengthHours: 12 };
const DEFAULT_MOON: MoonInfo = { cycleDay: 5, phase01: 0.5, illumination: 0.75, name: 'Full Moon' };
const DEFAULT_WEATHER: SkyWeatherInput = { cloudCover: 0.1, rainIntensity: 0, fogDensity: 0.02, season: 'Spring', lightningFlash: 0 };

export function createSkySystem(scene: THREE.Scene, _allowShadows: boolean): SkySystem {
  const skyGeo = new THREE.SphereGeometry(420, 32, 20);
  const uniforms = {
    uTopColor: { value: new THREE.Color('#4d89c9') },
    uHorizonColor: { value: new THREE.Color('#c8dff2') },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
    uMoonDir: { value: new THREE.Vector3(-0.4, -0.7, -0.3) },
    uNight: { value: 0.0 },
    uCloud: { value: 0.1 },
    uMoonIllum: { value: 0.75 },
    uFlash: { value: 0.0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -1000;
  scene.add(skyMesh);

  const fog = new THREE.FogExp2('#c8dff2', 0.0042);
  scene.fog = fog;
  scene.background = new THREE.Color('#c8dff2');

  const sunLight = new THREE.DirectionalLight('#fff2da', 2.45);
  sunLight.castShadow = false;
  sunLight.shadow.mapSize.set(1024, 1024);
  const d = 72;
  sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 260;
  sunLight.shadow.bias = -0.00045; sunLight.shadow.normalBias = 0.045;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool non-shadow-casting rim/back fill light so shaded facades show clear architectural form
  const rimLight = new THREE.DirectionalLight('#9dc2ea', 0.42);
  rimLight.castShadow = false;
  scene.add(rimLight);

  const moonLight = new THREE.DirectionalLight('#8ca6cc', 0.55);
  scene.add(moonLight);
  const hemiLight = new THREE.HemisphereLight('#a9cef2', '#6e6a56', 0.9);
  scene.add(hemiLight);

  const cDayTop = new THREE.Color('#3f7fc4'); const cDayHor = new THREE.Color('#cfe1ef');
  const cOverTop = new THREE.Color('#5a6775'); const cOverHor = new THREE.Color('#97a2ad');
  const cHazeHor = new THREE.Color('#e2d2b8'); const cWinterFogHor = new THREE.Color('#b8c3ce');
  const cDawnTop = new THREE.Color('#475c8a'); const cDawnHor = new THREE.Color('#e8a67c');
  const cNightTop = new THREE.Color('#0c1424'); const cNightHor = new THREE.Color('#19253b');
  const cSunDay = new THREE.Color('#fff2db'); const cSunLow = new THREE.Color('#ffb46f');
  const cHemiDay = new THREE.Color('#a8ccf0'); const cHemiOver = new THREE.Color('#8e9aa6');
  const cHemiNight = new THREE.Color('#23324d');
  const cGroundDay = new THREE.Color('#6c6853'); const cGroundNight = new THREE.Color('#1c2029');
  const _topTmp = new THREE.Color(); const _horTmp = new THREE.Color(); const _hemiTmp = new THREE.Color();

  let lastShadowTime = -1;
  let lastFocusX = 1e9;
  let lastFocusZ = 1e9;
  let lastOvercast = -1;

  const sys: SkySystem = {
    sunLight, rimLight, hemiLight, moonLight, nightFactor: 0, phase: 'Morning',
    update(
      timeOfDay01: number,
      solar: SolarInfo = DEFAULT_SOLAR,
      moon: MoonInfo = DEFAULT_MOON,
      weather: SkyWeatherInput = DEFAULT_WEATHER,
      focusX = 0,
      focusZ = 0,
    ): boolean {
      skyMesh.position.set(focusX, 0, focusZ);
      const wrapped = ((timeOfDay01 % 1) + 1) % 1;
      const hour = wrapped * 24;

      // Map hour onto seasonal sunrise/sunset so day length visibly changes across the year
      let sunAngle: number;
      if (hour >= solar.sunriseHour && hour <= solar.sunsetHour) {
        sunAngle = ((hour - solar.sunriseHour) / Math.max(1, solar.dayLengthHours)) * Math.PI;
      } else {
        const nightLen = 24 - solar.dayLengthHours;
        const hrsPastSet = hour > solar.sunsetHour ? hour - solar.sunsetHour : hour + (24 - solar.sunsetHour);
        sunAngle = Math.PI + (hrsPastSet / Math.max(1, nightLen)) * Math.PI;
      }

      const sx = Math.cos(sunAngle) * 0.85;
      const sy = Math.sin(sunAngle);
      const sz = 0.36 + (solar.dayLengthHours - 12.2) * -0.04;
      uniforms.uSunDir.value.set(sx, sy, sz).normalize();
      uniforms.uMoonDir.value.set(-sx, -sy, -sz).normalize();
      uniforms.uCloud.value = weather.cloudCover;
      uniforms.uMoonIllum.value = moon.illumination;
      uniforms.uFlash.value = weather.lightningFlash;

      const day = THREE.MathUtils.smoothstep(sy, -0.14, 0.25);
      const twilight = Math.max(0, 1 - Math.abs(sy) / 0.28) * THREE.MathUtils.smoothstep(sy, -0.22, 0.06);
      const night = 1 - day;
      uniforms.uNight.value = night;
      sys.nightFactor = night;

      const overcast = Math.min(1, weather.cloudCover * 0.65 + weather.rainIntensity * 0.65);
      _topTmp.copy(cDayTop).lerp(cOverTop, overcast);
      _horTmp.copy(cDayHor).lerp(cOverHor, overcast);
      if (weather.season === 'Summer' && weather.fogDensity > 0.15 && weather.rainIntensity < 0.1) {
        _horTmp.lerp(cHazeHor, Math.min(0.65, weather.fogDensity));
      } else if (weather.season === 'Winter' && weather.fogDensity > 0.15) {
        _horTmp.lerp(cWinterFogHor, Math.min(0.7, weather.fogDensity));
      }

      uniforms.uTopColor.value.copy(cNightTop).lerp(_topTmp, day).lerp(cDawnTop, twilight * 0.6 * (1 - overcast * 0.6));
      uniforms.uHorizonColor.value.copy(cNightHor).lerp(_horTmp, day).lerp(cDawnHor, twilight * 0.85 * (1 - overcast * 0.65));
      if (weather.lightningFlash > 0.01) {
        uniforms.uHorizonColor.value.lerp(cDayHor, weather.lightningFlash * 0.55);
      }

      fog.color.copy(uniforms.uHorizonColor.value);
      fog.density = 0.0036 + weather.fogDensity * 0.02 + weather.rainIntensity * 0.0065;
      (scene.background as THREE.Color).copy(uniforms.uHorizonColor.value);

      const snapX = Math.round(focusX / 4) * 4;
      const snapZ = Math.round(focusZ / 4) * 4;
      const sunDim = 1 - Math.min(0.72, weather.cloudCover * 0.45 + weather.rainIntensity * 0.45);
      sunLight.target.position.set(snapX, 0, snapZ);
      sunLight.position.set(
        snapX + uniforms.uSunDir.value.x * 130,
        uniforms.uSunDir.value.y * 130,
        snapZ + uniforms.uSunDir.value.z * 130,
      );
      sunLight.intensity = Math.max(0, sy > -0.08 ? day * 2.55 * sunDim : 0) + weather.lightningFlash * 2.8;
      sunLight.color.copy(cSunLow).lerp(cSunDay, THREE.MathUtils.smoothstep(sy, 0.02, 0.35));
      rimLight.position.set(
        -uniforms.uSunDir.value.x * 90,
        Math.max(24, uniforms.uSunDir.value.y * 55 + 22),
        -uniforms.uSunDir.value.z * 90,
      );
      rimLight.intensity = day * (0.36 + overcast * 0.12) + twilight * 0.22 + night * 0.12;

      // Moon phase directly scales night brightness! (0.28 New Moon .. 1.05 Full Moon)
      const moonBright = 0.25 + moon.illumination * 0.8;
      const moonCloudDim = 1 - weather.cloudCover * 0.45;
      moonLight.position.copy(uniforms.uMoonDir.value).multiplyScalar(120);
      moonLight.intensity = night * 0.85 * moonBright * moonCloudDim;

      _hemiTmp.copy(cHemiDay).lerp(cHemiOver, overcast * 0.7);
      hemiLight.color.copy(cHemiNight).lerp(_hemiTmp, day);
      hemiLight.groundColor.copy(cGroundNight).lerp(cGroundDay, day);
      const nightAmb = 0.24 + moon.illumination * 0.26;
      hemiLight.intensity = (nightAmb + day * (0.68 - overcast * 0.14)) + weather.lightningFlash * 0.65;

      // Dynamic phase label aligned with seasonal sunrise/sunset
      sys.phase =
        hour < solar.sunriseHour - 0.5 || hour >= solar.sunsetHour + 1.1 ? 'Night'
          : hour < solar.sunriseHour + 1.2 ? 'Dawn'
          : hour < 12 ? 'Morning'
          : hour < Math.max(13, solar.sunsetHour - 0.8) ? 'Afternoon'
          : hour < solar.sunsetHour + 1.1 ? 'Dusk'
          : 'Night';

      const timeDirty = lastShadowTime < 0 || Math.abs(wrapped - lastShadowTime) >= 0.0025 || Math.abs(wrapped - lastShadowTime) > 0.5;
      const focusDirty = snapX !== lastFocusX || snapZ !== lastFocusZ;
      const weatherDirty = Math.abs(overcast - lastOvercast) >= 0.12;
      if (timeDirty || focusDirty || weatherDirty) {
        lastShadowTime = wrapped;
        lastFocusX = snapX;
        lastFocusZ = snapZ;
        lastOvercast = overcast;
        return true;
      }
      return false;
    },
    setShadowQuality(enabled: boolean, size: number) {
      sunLight.castShadow = enabled;
      if (enabled && sunLight.shadow.mapSize.x !== size) {
        sunLight.shadow.mapSize.set(size, size);
        if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
      }
    },
    dispose() { skyGeo.dispose(); skyMat.dispose(); },
  };
  sys.update(6 / 24, DEFAULT_SOLAR, DEFAULT_MOON, DEFAULT_WEATHER);
  return sys;
}
