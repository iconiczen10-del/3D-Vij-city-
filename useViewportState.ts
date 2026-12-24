// useViewportState.ts — Tracks portrait-mode pause state and fullscreen status with safe fallback
import { useEffect, useState } from 'react';
import type { TownEngine } from './engine';

export function useViewportState(
  headless: boolean,
  engineRef: React.RefObject<TownEngine | null>,
) {
  const [isPortrait, setIsPortrait] = useState(false);
  const [fsLost, setFsLost] = useState(false);

  useEffect(() => {
    const checkOrient = () => {
      const portrait = !headless && window.innerHeight > window.innerWidth && window.innerWidth < 900;
      setIsPortrait(portrait);
      engineRef.current?.setOrientationPaused(portrait);
    };
    const checkFs = () => setFsLost(!document.fullscreenElement);
    checkOrient();
    window.addEventListener('resize', checkOrient);
    window.addEventListener('orientationchange', checkOrient);
    document.addEventListener('fullscreenchange', checkFs);
    document.addEventListener('webkitfullscreenchange', checkFs);
    return () => {
      window.removeEventListener('resize', checkOrient);
      window.removeEventListener('orientationchange', checkOrient);
      document.removeEventListener('fullscreenchange', checkFs);
      document.removeEventListener('webkitfullscreenchange', checkFs);
    };
  }, [headless, engineRef]);

  return { isPortrait, fsLost, setFsLost };
}
