// engineRender.ts — WebGL renderer creation, software-WebGL guard, PMREM environment, and frame pacing
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface RenderSetup {
  renderer: THREE.WebGLRenderer;
  envTex: THREE.Texture;
  isSoftGl: boolean;
  aniso: number;
  schedule(tick: () => void, isDisposed: () => boolean): void;
  cancel(): void;
  dispose(): void;
}

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function createRenderSetup(mount: HTMLElement, onContextLost: (lost: boolean) => void): RenderSetup {
  const isSoftGl = detectSoftwareGl();
  const renderer = new THREE.WebGLRenderer({ antialias: !isSoftGl, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  mount.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const handleLost = (e: Event) => { e.preventDefault(); onContextLost(true); };
  const handleRestored = () => onContextLost(false);
  renderer.domElement.addEventListener('webglcontextlost', handleLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

  let frameId = 0;
  let lastFrameTs = 0;
  const MIN_FRAME_MS = 1000 / 30;
  const schedule = (cb: () => void, isDisposed: () => boolean) => {
    if (!isSoftGl) {
      const gate = (ts: number) => {
        if (isDisposed()) return;
        // Tolerance of 1.5ms lets 60Hz displays cleanly run every other frame at 30 FPS
        if (lastFrameTs > 0 && ts - lastFrameTs < MIN_FRAME_MS - 1.5) {
          frameId = requestAnimationFrame(gate);
          return;
        }
        lastFrameTs = ts;
        cb();
      };
      frameId = requestAnimationFrame(gate);
      return;
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (isDisposed()) { if (sync) gl.deleteSync(sync); return; }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
      else { if (sync) gl.deleteSync(sync); frameId = window.setTimeout(cb, 80); }
    };
    frameId = window.setTimeout(poll, 5);
  };

  return {
    renderer,
    envTex,
    isSoftGl,
    aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    schedule,
    cancel: () => { cancelAnimationFrame(frameId); clearTimeout(frameId); },
    dispose: () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    },
  };
}
