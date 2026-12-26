// clutterBudget.ts — Low-quality progressive draw-call budget shedding clutter in user-confirmed priority order (~100 calls)
import type { QualityLevel } from './types';

export type ClutterTier = 0 | 1 | 2 | 3 | 4;

export interface ClutterShedTargets {
  setFlowersAndClutterVisible(vis: boolean): void;
  setSmokeAndBirdsVisible(vis: boolean): void;
  setLampsAndWiresVisible(vis: boolean): void;
  setFarRainAndPuddlesReduced(reduced: boolean): void;
}

export class ClutterBudgetController {
  public tier: ClutterTier = 0;
  private quality: QualityLevel = 'medium';
  private avgCalls = 60;
  private cooldown = 0;

  public setQuality(q: QualityLevel): void {
    this.quality = q;
    // High keeps ALL detail (Tier 0). Low starts at Tier 2 and auto-escalates up to Tier 4 if over ~105 draw calls.
    this.tier = q === 'low' ? 2 : 0;
    this.cooldown = 0.5;
  }

  public update(dt: number, drawCalls: number, targets: ClutterShedTargets): ClutterTier {
    if (this.quality !== 'low') {
      if (this.tier !== 0) this.tier = 0;
      targets.setFlowersAndClutterVisible(true);
      targets.setSmokeAndBirdsVisible(true);
      targets.setLampsAndWiresVisible(true);
      targets.setFarRainAndPuddlesReduced(false);
      return 0;
    }

    this.avgCalls = this.avgCalls * 0.88 + drawCalls * 0.12;
    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      if (this.avgCalls > 106 && this.tier < 4) {
        this.tier = (this.tier + 1) as ClutterTier;
        this.cooldown = 1.2;
      } else if (this.avgCalls < 74 && this.tier > 1) {
        this.tier = (this.tier - 1) as ClutterTier;
        this.cooldown = 2.0;
      }
    }

    // Priority order confirmed by user:
    // 1. Small flowers & street clutter
    // 2. Chimney smoke & distant birds
    // 3. Distant street lamps & wires
    // 4. Far rain streaks & puddle ripples
    targets.setFlowersAndClutterVisible(this.tier < 1);
    targets.setSmokeAndBirdsVisible(this.tier < 2);
    targets.setLampsAndWiresVisible(this.tier < 3);
    targets.setFarRainAndPuddlesReduced(this.tier >= 4);
    return this.tier;
  }
}
