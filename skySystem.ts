// skySystem.ts — Dynamic GLSL sky dome, sun/moon arc, twinkling stars, lighting rig, and horizon fog
import * as THREE from 'three';

export interface SkySystem {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  moonLight: THREE.DirectionalLight;
  nightFactor: number;
  phase: string;
  update(timeOfDay01: number): boolean;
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
  varying vec3 vDir;

  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
  }

  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));

    float sunAmt = max(dot(vDir, normalize(uSunDir)), 0.0);
    col += vec3(1.0, 0.78, 0.48) * pow(sunAmt, 14.0) * (1.0 - uNight * 0.9) * 0.52;
    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9982, 0.9994, sunAmt) * (1.0 - uNight) * 1.4;

    float moonAmt = max(dot(vDir, normalize(uMoonDir)), 0.0);
    col += vec3(0.75, 0.84, 1.0) * smoothstep(0.9986, 0.9995, moonAmt) * uNight * 1.1;

    if (uNight > 0.05 && vDir.y > 0.08) {
      vec3 cell = floor(vDir * 170.0);
      float s = hash3(cell);
      if (s > 0.9945) col += vec3(0.85, 0.9, 1.0) * uNight * (s - 0.9945) * 150.0 * smoothstep(0.08, 0.35, vDir.y);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createSkySystem(scene: THREE.Scene, allowShadows: boolean): SkySystem {
  const skyGeo = new THREE.SphereGeometry(380, 24, 16);
  const uniforms = {
    uTopColor: { value: new THREE.Color('#4d89c9') },
    uHorizonColor: { value: new THREE.Color('#c8dff2') },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
    uMoonDir: { value: new THREE.Vector3(-0.4, -0.7, -0.3) },
    uNight: { value: 0.0 },
  };
  const skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms, side: THREE.BackSide, depthWrite: false, fog: false });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  const fog = new THREE.FogExp2('#c8dff2', 0.0042);
  scene.fog = fog;
  scene.background = new THREE.Color('#c8dff2');

  const sunLight = new THREE.DirectionalLight('#fff2da', 2.4);
  sunLight.castShadow = allowShadows;
  sunLight.shadow.mapSize.set(1024, 1024);
  const d = 92;
  sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 280;
  sunLight.shadow.bias = -0.0005; sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const moonLight = new THREE.DirectionalLight('#8ca6cc', 0.55);
  scene.add(moonLight);
  const hemiLight = new THREE.HemisphereLight('#a9cef2', '#6e6a56', 0.9);
  scene.add(hemiLight);

  const cDayTop = new THREE.Color('#3f7fc4'); const cDayHor = new THREE.Color('#cfe1ef');
  const cDawnTop = new THREE.Color('#475c8a'); const cDawnHor = new THREE.Color('#e8a67c');
  const cNightTop = new THREE.Color('#0c1424'); const cNightHor = new THREE.Color('#19253b');
  const cSunDay = new THREE.Color('#fff2db'); const cSunLow = new THREE.Color('#ffb46f');
  const cHemiDay = new THREE.Color('#a8ccf0'); const cHemiNight = new THREE.Color('#23324d');
  const cGroundDay = new THREE.Color('#6c6853'); const cGroundNight = new THREE.Color('#1c2029');

  let lastTime = -1;
  let lastShadowTime = -1;

  const sys: SkySystem = {
    sunLight, hemiLight, moonLight, nightFactor: 0, phase: 'Morning',
    update(timeOfDay01: number): boolean {
      const wrapped = ((timeOfDay01 % 1) + 1) % 1;
      if (Math.abs(wrapped - lastTime) < 0.00008 && lastTime >= 0) return false;
      lastTime = wrapped;
      const hour = wrapped * 24;
      const angle = ((hour - 6) / 24) * Math.PI * 2;
      const sx = Math.cos(angle) * 0.85;
      const sy = Math.sin(angle);
      const sz = 0.36;
      uniforms.uSunDir.value.set(sx, sy, sz).normalize();
      uniforms.uMoonDir.value.set(-sx, -sy, -sz).normalize();

      const day = THREE.MathUtils.smoothstep(sy, -0.14, 0.25);
      const twilight = Math.max(0, 1 - Math.abs(sy) / 0.28) * THREE.MathUtils.smoothstep(sy, -0.22, 0.06);
      const night = 1 - day;
      uniforms.uNight.value = night;
      sys.nightFactor = night;

      uniforms.uTopColor.value.copy(cNightTop).lerp(cDayTop, day).lerp(cDawnTop, twilight * 0.65);
      uniforms.uHorizonColor.value.copy(cNightHor).lerp(cDayHor, day).lerp(cDawnHor, twilight * 0.88);
      fog.color.copy(uniforms.uHorizonColor.value);
      (scene.background as THREE.Color).copy(uniforms.uHorizonColor.value);

      sunLight.position.copy(uniforms.uSunDir.value).multiplyScalar(140);
      sunLight.intensity = Math.max(0, sy > -0.08 ? day * 2.55 : 0);
      sunLight.color.copy(cSunLow).lerp(cSunDay, THREE.MathUtils.smoothstep(sy, 0.02, 0.35));
      moonLight.position.copy(uniforms.uMoonDir.value).multiplyScalar(120);
      moonLight.intensity = night * 0.72;
      hemiLight.color.copy(cHemiNight).lerp(cHemiDay, day);
      hemiLight.groundColor.copy(cGroundNight).lerp(cGroundDay, day);
      hemiLight.intensity = 0.42 + day * 0.62;
      sys.phase = hour < 5.5 ? 'Night' : hour < 7.5 ? 'Dawn' : hour < 12 ? 'Morning' : hour < 17.5 ? 'Afternoon' : hour < 19.5 ? 'Dusk' : 'Night';

      if (lastShadowTime < 0 || Math.abs(wrapped - lastShadowTime) >= 0.0025 || Math.abs(wrapped - lastShadowTime) > 0.5) {
        lastShadowTime = wrapped;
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
  sys.update(9.5 / 24);
  return sys;
}
