import type { ModifierDefinition } from "../../core/types";

// The 34 modifier definitions. Level values are per instance level: [level 1, level 2, level 3].
// Every definition has one effect; the engine applies flat additions before multipliers.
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
      action: { kind: "mulDamage", values: levels(1.25, 1.4, 1.55) },
      text: "×{v} slot damage",
    },
  ],
};

export const reforge: ModifierDefinition = {
  id: "reforge",
  name: "Reforge",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addNumber", values: levels(1, 2, 3) },
      text: "Add +{v} to the paired number before other checks",
    },
  ],
};

export const steady: ModifierDefinition = {
  id: "steady",
  name: "Steady",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamage", values: levels(4, 6, 8) },
      text: "+{v} damage",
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
      text: "+{v} if the number is 6 or 7",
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
      action: { kind: "mulDamage", values: levels(1.5, 1.75, 2) },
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
      condition: { kind: "chance", pValues: [0.2, 0.25, 0.3] },
      action: { kind: "mulDamage", values: levels(2, 2, 2) },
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
      condition: { kind: "chance", pValues: [0.1, 0.15, 0.2] },
      action: { kind: "mulDamage", values: levels(3, 3, 3) },
      text: "{p}% chance of ×{v} slot damage",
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
      action: { kind: "addDamage", values: levels(15, 22, 30) },
      text: "+{v} if this number matches the mirrored slot",
    },
  ],
};

export const chainReaction: ModifierDefinition = {
  id: "chain_reaction",
  name: "Chain Reaction",
  type: "modifier",
  effects: [
    {
      condition: { kind: "damageHigherThanPrevious" },
      action: { kind: "addDamage", values: levels(5, 8, 12) },
      text: "+{v} if this slot's damage is higher than the previous slot's",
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

export const triplicate: ModifierDefinition = {
  id: "triplicate",
  name: "Triplicate",
  type: "modifier",
  effects: [
    {
      condition: { kind: "appearsAtLeast", count: 3 },
      action: { kind: "addDamage", values: levels(20, 30, 40) },
      text: "+{v} if this number appears at least three times",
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
      action: { kind: "addDamage", values: levels(15, 22, 30) },
      text: "+{v} if all five numbers are different",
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
      action: { kind: "addDamage", values: levels(10, 15, 20) },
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
      action: { kind: "addDamage", values: levels(20, 30, 40) },
      text: "+{v} on every 3rd cast of a stage",
    },
  ],
};

// ---------------------------------------------------------------- element, stage and armor

export const conduit: ModifierDefinition = {
  id: "conduit",
  name: "Conduit",
  type: "modifier",
  effects: [
    {
      condition: { kind: "elementActive" },
      action: { kind: "addDamage", values: levels(5, 8, 12) },
      text: "+{v} if the element is active",
    },
  ],
};

export const resonance: ModifierDefinition = {
  id: "resonance",
  name: "Resonance",
  type: "modifier",
  effects: [
    {
      condition: { kind: "elementActive" },
      action: { kind: "mulDamage", values: levels(1.15, 1.25, 1.35) },
      text: "×{v} slot damage if the element is active",
    },
  ],
};

export const firstBlood: ModifierDefinition = {
  id: "first_blood",
  name: "First Blood",
  type: "modifier",
  effects: [
    {
      condition: { kind: "firstCast" },
      action: { kind: "addDamage", values: levels(8, 12, 16) },
      text: "+{v} on the first cast of a stage",
    },
  ],
};

export const armorbreaker: ModifierDefinition = {
  id: "armorbreaker",
  name: "Armorbreaker",
  type: "modifier",
  effects: [
    {
      condition: { kind: "armorPresent" },
      action: { kind: "reduceArmor", values: levels(5, 8, 12) },
      text: "Ignore {v} points of the boss's armor this cast",
    },
  ],
};

export const MODIFIERS: readonly ModifierDefinition[] = [
  amplify,
  pierce,
  reforge,
  steady,
  highRoller,
  underdog,
  oddSpark,
  evenKeel,
  precision,
  critical,
  jackpot,
  opener,
  centerStage,
  crescendo,
  momentum,
  backbeat,
  sequence,
  mirror,
  chainReaction,
  pairBond,
  loneWolf,
  apex,
  bedrock,
  ladder,
  exactPair,
  triplicate,
  spectrum,
  overtake,
  pulse,
  triad,
  conduit,
  resonance,
  firstBlood,
  armorbreaker,
];

export const MODIFIERS_BY_ID = new Map(MODIFIERS.map((card) => [card.id, card]));

// Two copies of each of these five are the starting modifier deck.
export const STARTER_MODIFIER_IDS = [
  "amplify",
  "pierce",
  "high_roller",
  "underdog",
  "crescendo",
] as const;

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
