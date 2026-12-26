// MapInfoCard.tsx — Floating white info card for clicked map buildings, landmarks, citizens, and vehicles
import React from 'react';
import { X } from 'lucide-react';
import type { TownEngine } from './engine';
import type { MapSelection } from './mapCamera';
import type { MapLandmarkInfo } from './mapCatalog';
import { BuildingCardBody, CitizenCardBody, LandmarkCardBody, VehicleCardBody } from './MapInfoSections';

interface MapInfoCardProps {
  engine: TownEngine;
  selection: MapSelection;
  landmarks: MapLandmarkInfo[];
  playerX: number;
  playerZ: number;
  onSelectNpc(id: string): void;
  onClose(): void;
}

export const MapInfoCard: React.FC<MapInfoCardProps> = ({
  engine, selection, landmarks, playerX, playerZ, onSelectNpc, onClose,
}) => {
  if (!selection) return null;

  let title = '';
  let body: React.ReactNode = null;

  if (selection.kind === 'building') {
    const b = engine.plan.buildings.find((it) => it.id === selection.id);
    if (!b) return null;
    title = b.name;
    const occupants = engine.npcSim.npcs.filter((n) => n.locationKind === 'interior' && n.buildingId === b.id);
    body = (
      <BuildingCardBody
        building={b}
        occupants={occupants}
        powerOnline={engine.breakable.powerOnline}
        playerX={playerX}
        playerZ={playerZ}
        onSelectNpc={onSelectNpc}
      />
    );
  } else if (selection.kind === 'landmark') {
    const lm = landmarks.find((it) => it.id === selection.id);
    if (!lm) return null;
    title = lm.name;
    body = <LandmarkCardBody landmark={lm} playerX={playerX} playerZ={playerZ} />;
  } else if (selection.kind === 'npc') {
    const npc = engine.npcSim.getSnapshot(selection.id);
    if (!npc) return null;
    title = npc.name;
    body = <CitizenCardBody npc={npc} />;
  } else if (selection.kind === 'vehicle') {
    const veh = engine.getVehicles().find((it) => it.id === selection.id);
    if (!veh) return null;
    title = veh.label;
    body = <VehicleCardBody vehicle={veh} playerX={playerX} playerZ={playerZ} />;
  }

  return (
    <aside
      role="dialog"
      aria-label={title}
      className="pointer-events-auto absolute bottom-3 left-3 z-20 w-[min(296px,calc(100vw-88px))] rounded-xl border border-[#dadce0] bg-white p-3.5 text-[#202124] shadow-lg sm:bottom-auto sm:top-16"
    >
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <h3 className="text-[15px] font-semibold leading-snug text-[#202124]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close info card"
          className="-mr-1.5 -mt-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5f6368] transition-colors hover:bg-[#f1f3f4] hover:text-[#202124]"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>
      {body}
    </aside>
  );
};
