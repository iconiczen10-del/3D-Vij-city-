// HudOverlays.tsx — Active room/door caption, door open & light switch buttons, and WebGL context notice
import React from 'react';
import { Car, DoorOpen, Lightbulb, LightbulbOff } from 'lucide-react';
import { DrivingHud } from './DrivingHud';
import type { HudSnapshot } from './types';

interface HudBottomCenterProps {
  hud: HudSnapshot;
  onToggleDoor(doorId: string): void;
  onToggleLight(roomId: string): void;
  onEnterVehicle?(): void;
  onHorn?(): void;
  onLights?(): void;
  onExitVehicle?(): void;
}

export const HudBottomCenter: React.FC<HudBottomCenterProps> = ({
  hud, onToggleDoor, onToggleLight, onEnterVehicle, onHorn, onLights, onExitVehicle,
}) => {
  const { insideRoom, nearBuilding, actionDoor, actionSwitch, inspectedLabel, powerOnline, driveHud, nearVehicleLabel } = hud;
  const blackout = powerOnline === false;
  if (driveHud) {
    return (
      <DrivingHud
        drive={driveHud}
        onHorn={() => onHorn?.()}
        onLights={() => onLights?.()}
        onExit={() => onExitVehicle?.()}
      />
    );
  }
  if (!insideRoom && !nearBuilding && !actionDoor && !actionSwitch && !inspectedLabel && !blackout && !nearVehicleLabel) return null;

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1.5">
      {blackout && (
        <div className="rounded-md border border-[#d46b4b]/50 bg-[#231513]/90 px-3 py-1 text-center text-[11px] font-medium text-[#f2c6b6]">
          Power offline · Town blackout
        </div>
      )}
      {inspectedLabel && (
        <div className="rounded-md border border-white/15 bg-[#12181d]/88 px-3 py-1 text-center text-xs text-[#e6c478]">
          {inspectedLabel}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {nearVehicleLabel && (
          <button
            type="button"
            onClick={() => onEnterVehicle?.()}
            className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#e6c478]/50 bg-[#12181d]/90 px-3 py-1.5 text-xs font-medium text-[#e6c478] hover:bg-[#1e272e]"
          >
            <Car className="h-3.5 w-3.5" />
            <span>Drive {nearVehicleLabel}</span>
          </button>
        )}
        {actionDoor && (
          <button
            type="button"
            onClick={() => onToggleDoor(actionDoor.id)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-white/20 bg-[#12181d]/88 px-3 py-1.5 text-xs font-medium text-[#f4f0e6] hover:bg-[#1e272e]"
          >
            <DoorOpen className="h-3.5 w-3.5 text-[#e6c478]" />
            <span>{actionDoor.isOpen ? 'Close door' : 'Open door'}</span>
          </button>
        )}
        {actionSwitch && (
          <button
            type="button"
            onClick={() => onToggleLight(actionSwitch.id)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-white/20 bg-[#12181d]/88 px-3 py-1.5 text-xs font-medium text-[#f4f0e6] hover:bg-[#1e272e]"
          >
            {actionSwitch.lightOn ? <Lightbulb className="h-3.5 w-3.5 text-[#e6c478]" /> : <LightbulbOff className="h-3.5 w-3.5 text-white/60" />}
            <span>{actionSwitch.lightOn ? 'Lights off' : 'Lights on'}</span>
          </button>
        )}
      </div>

      {insideRoom ? (
        <div className="rounded-md border border-white/15 bg-[#12181d]/82 px-3 py-1 text-center text-xs text-[#f3efe5]">
          <span className="font-semibold">{insideRoom.buildingName}</span>
          <span className="mx-1.5 text-white/40">·</span>
          <span>{insideRoom.roomName}</span>
          <span className="mx-1.5 text-white/40">·</span>
          <span className="text-white/75 tabular-nums">F{insideRoom.floor + 1}</span>
        </div>
      ) : nearBuilding ? (
        <div className="rounded-md border border-white/15 bg-[#12181d]/82 px-3 py-1 text-center text-xs text-[#f3efe5]">
          <span className="font-semibold">{nearBuilding.name}</span>
          <span className="mx-1.5 text-white/40">·</span>
          <span className="capitalize text-white/75">{nearBuilding.category}</span>
          {nearBuilding.capacity > 0 && (
            <>
              <span className="mx-1.5 text-white/40">·</span>
              <span className="text-white/75 tabular-nums">{nearBuilding.capacity} residents</span>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
};

export const ContextLostNotice: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#12181d]/90 p-6 text-center text-sm text-[#f3efe5]">
      Graphics context paused. Reload the page if the scene does not resume.
    </div>
  );
};
