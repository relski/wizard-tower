export type StackName = "burn";
export type ModifierLevel = 1 | 2 | 3;

export type NumberCard = { kind: "number", value: number };

export type ModifierInstance = {
  instanceId: string,
  cardId: string,
  level: ModifierLevel,
};

// A slot modifier's condition. Conditions that compare numbers use the five base numbers from
// the cast hand; slot-local number checks use the effective number after half value and Reforge.
export type ModifierCondition =
  | { kind: "always" }
  | { kind: "numberAtLeast", value: number }
  | { kind: "numberAtMost", value: number }
  | { kind: "numberEquals", value: number }
  | { kind: "numberParity", parity: "odd" | "even" }
  | { kind: "slot", slot: number }                    // 0-based
  | { kind: "slotAtLeast", slot: number }             // 0-based; slot and every later slot
  | { kind: "numberHigherThanPrevious" }
  | { kind: "numberLowerThanPrevious" }
  | { kind: "numberExactlyOneHigherThanPrevious" }
  | { kind: "mirrorMatch" }                           // 1<->5, 2<->4; slot 3 never
  | { kind: "damageHigherThanPrevious" }
  | { kind: "anotherSlotSameNumber" }
  | { kind: "noOtherSlotSameNumber" }
  | { kind: "highestNumber" }
  | { kind: "lowestNumber" }
  | { kind: "adjacentDiffersByOne" }
  | { kind: "appearsExactlyTwice" }
  | { kind: "appearsAtLeast", count: number }
  | { kind: "allNumbersDifferent" }
  | { kind: "numberAboveAverage" }
  | { kind: "everyNthCast", n: number }
  | { kind: "firstCast" }
  | { kind: "chance", pValues: readonly [number, number, number] }
  | { kind: "elementActive" }
  | { kind: "armorPresent" };

// Values are per modifier level: index 0 is level 1, index 2 is level 3.
export type ModifierAction =
  | { kind: "addNumber", values: readonly [number, number, number] }
  | { kind: "addDamage", values: readonly [number, number, number] }
  | { kind: "mulDamage", values: readonly [number, number, number] }
  | { kind: "reduceArmor", values: readonly [number, number, number] };

export type ModifierEffect = {
  condition: ModifierCondition,
  action: ModifierAction,
  text: string,  // "{v}" = the level's action value, "{p}" = the level's chance percent
};

export type ModifierDefinition = {
  id: string,
  name: string,
  type: "modifier",
  effects: ModifierEffect[],
};

// Element effects apply once to the combined five-slot total, in data order.
export type ElementEffect =
  | { kind: "addDamage", value: number }
  | { kind: "addDamagePerStack", stack: StackName, value: number }
  | { kind: "addStack", stack: StackName }
  | { kind: "mulTotalOnNthCast", n: number, factor: number }
  | { kind: "chanceMulTotal", p: number, factor: number }
  | { kind: "addDamagePerLowNumber", threshold: number, value: number }
  | { kind: "addDamageIfDistinctAtLeast", count: number, value: number };

export type ElementDefinition = {
  id: string,
  name: string,
  type: "element",
  description: string,
  effects: ElementEffect[],
};

export type Card = ElementDefinition | ModifierDefinition;

// Boss/elite rules that survive the dual-deck redesign.
export type StageRule =
  | { kind: "halfValueAbove", threshold: number }   // number cards above this count as half value
  | { kind: "silenceElement" }                      // the element's cast-level effect does not trigger
  | { kind: "armor", value: number }                // every cast loses this much damage (never below 0)
  | { kind: "regeneration", heal: number }          // heals after every cast that does not end the stage
  | { kind: "halfFirstCast" }                       // the first cast deals half damage
  | { kind: "sealedSlot", slot: number };           // this slot's modifier does nothing (0 = slot 1)

export type IntegerRange = { minValue: number, maxValue: number };

export type StageStatus = "ready" | "cleared" | "failed";

export type StageState = {
  name: string,
  rule: StageRule | null,
  targetHp: number,
  castsRemaining: number,
  castNumber: number,               // 1-based; starts at 1
  totalDamage: number,
  numberDrawPile: NumberCard[],
  numberDiscardPile: NumberCard[],
  modifierDrawPile: ModifierInstance[],
  modifierDiscardPile: ModifierInstance[],
  numbers: NumberCard[],            // the current hand, five cards while ready
  modifiers: ModifierInstance[],    // the current hand, five instances while ready
  assignments: number[],            // slot -> index into modifiers; always a permutation
  stacks: Partial<Record<StackName, number>>,
  status: StageStatus,
  seed: number,                     // RNG state: pass it to nextRandom/shuffle and keep the seed
};

export type StageConfig = {
  name: string,
  hp: IntegerRange,
  hpGrowthPerRound: IntegerRange,
  casts: number,
  rule: StageRule | null,
};

export type StageSetup = { name: string, hp: number, casts: number, rule: StageRule | null };

export type SlotResult = {
  slot: number,           // 0-based
  number: number,         // effective number after half value and Reforge
  modifierName: string,
  level: ModifierLevel,
  damage: number,
  active: boolean,        // the modifier's condition fired
  sealed: boolean,        // the slot's modifier was sealed
};

export type TraceStep = { source: string, description: string, total: number };

export type CastResult = {
  score: number,
  trace: TraceStep[],
  slots: SlotResult[],
  nextState: StageState,
};

export type CastPreview = {
  slots: SlotResult[],
  total: number,          // after deterministic element and boss effects
  slotTotal: number,      // the five slots added together, before the element
  elementBonus: number,   // what the element added to the slot total (0 when silenced)
  ruleAdjustment: number, // what boss rules changed after the element: zero or negative
  chancePending: boolean, // a chance effect was skipped
};
