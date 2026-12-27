// vijSystems.ts — Unified coordinator for chain of command, owned transport fleet, fuel prices, and NPC Brain 2.0
import { createChainOfCommand, stepChainOfCommand, type ChainOfCommandState } from './chainOfCommand';
import { createNpcBrain2, getBrain2Summary, stepNpcBrain2, type NpcBrain2State } from './npcBrain2';
import type { NpcAgent } from './npcTypes';
import { updateFuelPriceDaily } from './transportEconomy';
import { createTransportFleet, stepTransportFleet, type TransportFleetState } from './transportFleet';

export interface VijSystems {
  readonly chain: ChainOfCommandState;
  readonly fleet: TransportFleetState;
  readonly brain2: NpcBrain2State;
  step(dtSec: number, dayIndex: number, hour: number, isRaining: boolean, nightFactor: number): void;
  getNpcTransportInfo(npcId: string): { mode: string; goal: string | null; ownedId: string | null; lastMemory: string | null };
}

export function createVijSystems(npcs: NpcAgent[]): VijSystems {
  const chain = createChainOfCommand();
  const fleet = createTransportFleet(npcs);
  const brain2 = createNpcBrain2(npcs, fleet);

  return {
    chain,
    fleet,
    brain2,
    step: (dtSec, dayIndex, hour, isRaining, nightFactor) => {
      updateFuelPriceDaily(fleet.economy, dayIndex);
      stepChainOfCommand(chain, npcs, dayIndex);
      stepTransportFleet(fleet, dtSec, npcs, nightFactor);
      stepNpcBrain2(brain2, npcs, fleet, dayIndex, hour, isRaining);
    },
    getNpcTransportInfo: (npcId) => getBrain2Summary(brain2, npcId),
  };
}
