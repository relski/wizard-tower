import type { StageConfig, StageRule } from "../../core/types";

// The rules a boss can get. When a boss stage starts, one rule is rolled from this list with the
// seeded RNG, whichever boss it is, so the same boss can come with different rules.
// Numbers are placeholders to tune with playtests and the balance simulation.
// Silenced Element is left out of the pool for now: with the starting decks it won 0% of fights
// against every element, because the element is up to half of a hand's damage. The rule is still
// defined in core (types, scoring, descriptions and the save check), so a save that holds it still
// loads, and putting `{ kind: "silenceElement" }` back here turns it on again.
export const BOSS_RULES = [
  { kind: "halfValueAbove", threshold: 3 },
  { kind: "armor", value: 20 },
  { kind: "regeneration", heal: 30 },
  { kind: "halfFirstCast" },
  { kind: "sealedSlot", slot: 0 },
  { kind: "reflection", damagePerDuplicate: 10 },
  { kind: "fortified", reductionPercent: 15 },
  { kind: "disruption" },
  { kind: "enrage", increasePerCastPercent: 10, maxResistancePercent: 50 },
  { kind: "evenHalved" },
  { kind: "shadowVeil" },
  { kind: "ancientWard", slot: 0 },
  { kind: "chaos", numberReduction: 4 },
  { kind: "lastStand", hpThresholdPercent: 50, damageReductionPercent: 30 },
  { kind: "bloodPact", healPerActiveModifier: 10 },
  { kind: "arcaneBarrier", elementReductionPercent: 50 },
  { kind: "unstableMagic", bonusEvery: 3, bonusMultiplier: 2, penaltyMultiplier: 0.65 },
  { kind: "punishment", uniqueBonus: 0, repeatedPenalty: 10 },
  { kind: "ironWill", maxMultiplier: 1.5 },
] as const satisfies readonly StageRule[];

// The bosses have the same numbers for now: what sets the fights apart is the rolled rule, and
// the numbers should be tuned per boss after the balance simulation. The rule is left null here
// because it is rolled when the stage starts (see startStage in state/game.ts).
function boss(name: string): StageConfig {
  return {
    name,
    hp: { minValue: 400, maxValue: 500 },
    hpGrowthPerRound: { minValue: 50, maxValue: 75 },
    casts: 5,
    rule: null,
  };
}

export const towerWarden = boss("Tower Warden");
export const hollowArchmage = boss("Hollow Archmage");
export const brassSentinel = boss("Brass Sentinel");
export const hexweaver = boss("Hexweaver");
export const briarTroll = boss("Briar Troll");
export const slumberingTitan = boss("Slumbering Titan");
export const iceGolem = boss("Ice Golem");
export const sigilKeeper = boss("Sigil Keeper");
