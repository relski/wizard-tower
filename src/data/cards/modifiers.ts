import type { ModifierDefinition } from "../../core/types";

// The 42 modifier definitions. Level values are per instance level: [level 1, level 2, level 3].
// A modifier changes only the damage of its own slot, and every definition has one effect, so a
// multiplier only ever multiplies the slot's number: multipliers are big for that reason.
// The numbers are starting values for the dual-deck scoring model, not final balance.

const levels = (one: number, two: number, three: number): readonly [number, number, number] =>
  [one, two, three];

// ---------------------------------------------------------------- direct damage and numbers

export const amplify: ModifierDefinition = {
  id: "amplify",
  name: "Amplify",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamage", values: levels(6, 9, 12) },
      text: "+{v} damage",
    },
  ],
};

export const pierce: ModifierDefinition = {
  id: "pierce",
  name: "Pierce",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "mulDamage", values: levels(2, 2.5, 3) },
      text: "×{v} slot damage",
    },
  ],
};

export const mimic: ModifierDefinition = {
  id: "mimic",
  name: "Mimic",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "mimicHighest", values: levels(2, 4, 6) },
      text: "Counts as the hand's highest number, +{v}",
    },
  ],
};

export const highRoller: ModifierDefinition = {
  id: "high_roller",
  name: "High Roller",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberAtLeast", value: 6 },
      action: { kind: "addDamage", values: levels(10, 16, 22) },
      text: "+{v} if the number is 6 or higher",
    },
  ],
};

export const underdog: ModifierDefinition = {
  id: "underdog",
  name: "Underdog",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberAtMost", value: 2 },
      action: { kind: "addDamage", values: levels(14, 20, 26) },
      text: "+{v} if the number is 1 or 2",
    },
  ],
};

export const oddSpark: ModifierDefinition = {
  id: "odd_spark",
  name: "Odd Spark",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberParity", parity: "odd" },
      action: { kind: "addDamage", values: levels(6, 9, 12) },
      text: "+{v} if the number is odd",
    },
  ],
};

export const evenKeel: ModifierDefinition = {
  id: "even_keel",
  name: "Even Keel",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberParity", parity: "even" },
      action: { kind: "addDamage", values: levels(6, 9, 12) },
      text: "+{v} if the number is even",
    },
  ],
};

export const precision: ModifierDefinition = {
  id: "precision",
  name: "Precision",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberEquals", value: 4 },
      action: { kind: "mulDamage", values: levels(4, 5, 6) },
      text: "×{v} if the number is 4",
    },
  ],
};

export const critical: ModifierDefinition = {
  id: "critical",
  name: "Critical",
  type: "modifier",
  effects: [
    {
      condition: { kind: "chance", pValues: [0.35, 0.4, 0.45] },
      action: { kind: "mulDamage", values: levels(4, 4, 5) },
      text: "{p}% chance of ×{v} slot damage",
    },
  ],
};

export const jackpot: ModifierDefinition = {
  id: "jackpot",
  name: "Jackpot",
  type: "modifier",
  effects: [
    {
      condition: { kind: "chance", pValues: [0.15, 0.2, 0.25] },
      action: { kind: "mulDamage", values: levels(8, 8, 10) },
      text: "{p}% chance of ×{v} slot damage",
    },
  ],
};

export const spread: ModifierDefinition = {
  id: "spread",
  name: "Spread",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamagePer", unit: { kind: "handSpread" }, values: levels(2, 3, 4) },
      text: "+{v} per point between the hand's highest and lowest number",
    },
  ],
};

export const heft: ModifierDefinition = {
  id: "heft",
  name: "Heft",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: {
        kind: "addDamagePer",
        unit: { kind: "numbersAtLeast", value: 6 },
        values: levels(4, 6, 8),
      },
      text: "+{v} per number of 6 or higher in the hand",
    },
  ],
};

// ---------------------------------------------------------------- slot position and neighbors

export const opener: ModifierDefinition = {
  id: "opener",
  name: "Opener",
  type: "modifier",
  effects: [
    {
      condition: { kind: "slot", slot: 0 },
      action: { kind: "addDamage", values: levels(12, 18, 24) },
      text: "+{v} in slot 1",
    },
  ],
};

export const centerStage: ModifierDefinition = {
  id: "center_stage",
  name: "Center Stage",
  type: "modifier",
  effects: [
    {
      condition: { kind: "slot", slot: 2 },
      action: { kind: "addDamage", values: levels(8, 12, 16) },
      text: "+{v} in slot 3",
    },
  ],
};

export const crescendo: ModifierDefinition = {
  id: "crescendo",
  name: "Crescendo",
  type: "modifier",
  effects: [
    {
      condition: { kind: "slotAtLeast", slot: 3 },
      action: { kind: "addDamage", values: levels(12, 18, 24) },
      text: "+{v} in slot 4 or 5",
    },
  ],
};

export const climb: ModifierDefinition = {
  id: "climb",
  name: "Climb",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamagePer", unit: { kind: "slotPosition" }, values: levels(2, 3, 4) },
      text: "+{v} for each step of the slot's position (slot 5 counts five times)",
    },
  ],
};

export const homecoming: ModifierDefinition = {
  id: "homecoming",
  name: "Homecoming",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberEqualsSlotNumber" },
      action: { kind: "addDamage", values: levels(16, 24, 32) },
      text: "+{v} if the number equals its slot number (1 to 5)",
    },
  ],
};

export const momentum: ModifierDefinition = {
  id: "momentum",
  name: "Momentum",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberHigherThanPrevious" },
      action: { kind: "addDamage", values: levels(10, 15, 20) },
      text: "+{v} if this number is higher than the previous slot's",
    },
  ],
};

export const backbeat: ModifierDefinition = {
  id: "backbeat",
  name: "Backbeat",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberLowerThanPrevious" },
      action: { kind: "addDamage", values: levels(10, 15, 20) },
      text: "+{v} if this number is lower than the previous slot's",
    },
  ],
};

export const sequence: ModifierDefinition = {
  id: "sequence",
  name: "Sequence",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberExactlyOneHigherThanPrevious" },
      action: { kind: "addDamage", values: levels(15, 22, 30) },
      text: "+{v} if this number is exactly 1 higher than the previous slot's",
    },
  ],
};

export const mirror: ModifierDefinition = {
  id: "mirror",
  name: "Mirror",
  type: "modifier",
  effects: [
    {
      condition: { kind: "mirrorMatch" },
      action: { kind: "addDamage", values: levels(60, 90, 120) },
      text: "+{v} if this number matches the mirrored slot",
    },
  ],
};

export const complement: ModifierDefinition = {
  id: "complement",
  name: "Complement",
  type: "modifier",
  effects: [
    {
      condition: { kind: "sumWithPreviousEquals", value: 8 },
      action: { kind: "addDamage", values: levels(18, 27, 36) },
      text: "+{v} if this number and the previous slot's number add up to 8",
    },
  ],
};

export const doublet: ModifierDefinition = {
  id: "doublet",
  name: "Doublet",
  type: "modifier",
  effects: [
    {
      condition: { kind: "adjacentSameNumber" },
      action: { kind: "addDamage", values: levels(24, 36, 48) },
      text: "+{v} if an adjacent slot has the same number",
    },
  ],
};

export const cluster: ModifierDefinition = {
  id: "cluster",
  name: "Cluster",
  type: "modifier",
  effects: [
    {
      condition: { kind: "neighborhoodAverageAtLeast", value: 5 },
      action: { kind: "addDamage", values: levels(12, 18, 24) },
      text: "+{v} if this number and its neighbors average 5 or more",
    },
  ],
};

export const contrast: ModifierDefinition = {
  id: "contrast",
  name: "Contrast",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: {
        kind: "addDamagePer",
        unit: { kind: "differenceFromPrevious" },
        values: levels(2, 3, 4),
      },
      text: "+{v} per point of difference from the previous slot's number",
    },
  ],
};

// ---------------------------------------------------------------- hand pattern and timing

export const pairBond: ModifierDefinition = {
  id: "pair_bond",
  name: "Pair Bond",
  type: "modifier",
  effects: [
    {
      condition: { kind: "anotherSlotSameNumber" },
      action: { kind: "addDamage", values: levels(10, 15, 20) },
      text: "+{v} if another slot has the same number",
    },
  ],
};

export const loneWolf: ModifierDefinition = {
  id: "lone_wolf",
  name: "Lone Wolf",
  type: "modifier",
  effects: [
    {
      condition: { kind: "noOtherSlotSameNumber" },
      action: { kind: "addDamage", values: levels(10, 15, 20) },
      text: "+{v} if no other slot has the same number",
    },
  ],
};

export const apex: ModifierDefinition = {
  id: "apex",
  name: "Apex",
  type: "modifier",
  effects: [
    {
      condition: { kind: "highestNumber" },
      action: { kind: "addDamage", values: levels(12, 18, 24) },
      text: "+{v} if tied for the highest number",
    },
  ],
};

export const bedrock: ModifierDefinition = {
  id: "bedrock",
  name: "Bedrock",
  type: "modifier",
  effects: [
    {
      condition: { kind: "lowestNumber" },
      action: { kind: "addDamage", values: levels(12, 18, 24) },
      text: "+{v} if tied for the lowest number",
    },
  ],
};

export const ladder: ModifierDefinition = {
  id: "ladder",
  name: "Ladder",
  type: "modifier",
  effects: [
    {
      condition: { kind: "adjacentDiffersByOne" },
      action: { kind: "addDamage", values: levels(8, 12, 16) },
      text: "+{v} if either adjacent slot differs by exactly 1",
    },
  ],
};

export const exactPair: ModifierDefinition = {
  id: "exact_pair",
  name: "Exact Pair",
  type: "modifier",
  effects: [
    {
      condition: { kind: "appearsExactlyTwice" },
      action: { kind: "addDamage", values: levels(16, 24, 32) },
      text: "+{v} if this number appears exactly twice",
    },
  ],
};

export const spectrum: ModifierDefinition = {
  id: "spectrum",
  name: "Spectrum",
  type: "modifier",
  effects: [
    {
      condition: { kind: "allNumbersDifferent" },
      action: { kind: "addDamage", values: levels(23, 34, 46) },
      text: "+{v} if all five numbers are different",
    },
  ],
};

export const straight: ModifierDefinition = {
  id: "straight",
  name: "Straight",
  type: "modifier",
  effects: [
    {
      condition: { kind: "handHasRun", length: 3 },
      action: { kind: "addDamage", values: levels(12, 18, 24) },
      text: "+{v} if the hand has three consecutive values",
    },
  ],
};

export const overtake: ModifierDefinition = {
  id: "overtake",
  name: "Overtake",
  type: "modifier",
  effects: [
    {
      condition: { kind: "numberAboveAverage" },
      action: { kind: "addDamage", values: levels(10, 15, 20) },
      text: "+{v} if this number is above the hand average",
    },
  ],
};

export const pulse: ModifierDefinition = {
  id: "pulse",
  name: "Pulse",
  type: "modifier",
  effects: [
    {
      condition: { kind: "everyNthCast", n: 2 },
      action: { kind: "addDamage", values: levels(18, 27, 36) },
      text: "+{v} on every 2nd cast of a stage",
    },
  ],
};

export const triad: ModifierDefinition = {
  id: "triad",
  name: "Triad",
  type: "modifier",
  effects: [
    {
      condition: { kind: "everyNthCast", n: 3 },
      action: { kind: "addDamage", values: levels(30, 45, 60) },
      text: "+{v} on every 3rd cast of a stage",
    },
  ],
};

export const warmup: ModifierDefinition = {
  id: "warmup",
  name: "Warmup",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamagePer", unit: { kind: "castsMade" }, values: levels(4, 5, 6) },
      text: "+{v} per cast already made in this stage",
    },
  ],
};

// ---------------------------------------------------------------- stage and deck state

export const finisher: ModifierDefinition = {
  id: "finisher",
  name: "Finisher",
  type: "modifier",
  effects: [
    {
      condition: { kind: "enemyBelowHalfHp" },
      action: { kind: "addDamage", values: levels(21, 31, 40) },
      text: "+{v} if the enemy has less than half its HP left",
    },
  ],
};

export const ambush: ModifierDefinition = {
  id: "ambush",
  name: "Ambush",
  type: "modifier",
  effects: [
    {
      condition: { kind: "enemyAtLeastHalfHp" },
      action: { kind: "addDamage", values: levels(14, 20, 26) },
      text: "+{v} while the enemy has at least half its HP left",
    },
  ],
};

export const austerity: ModifierDefinition = {
  id: "austerity",
  name: "Austerity",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: {
        kind: "addDamagePer",
        unit: { kind: "modifierDeckBelow", size: 12 },
        values: levels(2, 3, 4),
      },
      text: "+{v} per modifier card below 12 in your deck",
    },
  ],
};

export const paredDown: ModifierDefinition = {
  id: "pared_down",
  name: "Pared Down",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: {
        kind: "addDamagePer",
        unit: { kind: "numberDeckBelow", size: 16 },
        values: levels(2, 3, 4),
      },
      text: "+{v} per number card below 16 in your deck",
    },
  ],
};

export const hoard: ModifierDefinition = {
  id: "hoard",
  name: "Hoard",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamagePer", unit: { kind: "goldPer", size: 10 }, values: levels(2, 3, 4) },
      text: "+{v} per 10 gold held",
    },
  ],
};

export const MODIFIERS: readonly ModifierDefinition[] = [
  amplify,
  pierce,
  mimic,
  highRoller,
  underdog,
  oddSpark,
  evenKeel,
  precision,
  critical,
  jackpot,
  spread,
  heft,
  opener,
  centerStage,
  crescendo,
  climb,
  homecoming,
  momentum,
  backbeat,
  sequence,
  mirror,
  complement,
  doublet,
  cluster,
  contrast,
  pairBond,
  loneWolf,
  apex,
  bedrock,
  ladder,
  exactPair,
  spectrum,
  straight,
  overtake,
  pulse,
  triad,
  warmup,
  finisher,
  ambush,
  austerity,
  paredDown,
  hoard,
];

export const MODIFIERS_BY_ID = new Map(MODIFIERS.map((card) => [card.id, card]));

// one line of text for the UI, at the given instance level
export function describeModifier(card: ModifierDefinition, level: 1 | 2 | 3): string {
  return card.effects
    .map((effect) => {
      const value = effect.action.values[level - 1];
      const chance = effect.condition.kind === "chance"
        ? Math.round(effect.condition.pValues[level - 1] * 100)
        : 0;

      return effect.text.replaceAll("{v}", String(value)).replaceAll("{p}", String(chance));
    })
    .join("; ");
}
