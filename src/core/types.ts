export type StackName = "burn";
export type ModifierLevel = 1 | 2 | 3;

export type NumberCard = { kind: "number", value: number };

export type ModifierInstance = {
  instanceId: string,
  cardId: string,
  level: ModifierLevel,
};

// A slot modifier's condition. Conditions that compare numbers use the five base numbers from
// the cast hand; slot-local number checks use the effective number after half value and Mimic.
// A condition may read the hand, the neighbouring numbers, the slot's position and the stage, but
// never another slot's modifier or damage: a modifier only ever changes its own slot.
export type ModifierCondition =
  | { kind: "always" }
  | { kind: "numberAtLeast", value: number }
  | { kind: "numberAtMost", value: number }
  | { kind: "numberEquals", value: number }
  | { kind: "numberParity", parity: "odd" | "even" }
  | { kind: "numberEqualsSlotNumber" }                // the number is the slot's position (1 to 5)
  | { kind: "slot", slot: number }                    // 0-based
  | { kind: "slotAtLeast", slot: number }             // 0-based; slot and every later slot
  | { kind: "numberHigherThanPrevious" }
  | { kind: "numberLowerThanPrevious" }
  | { kind: "numberExactlyOneHigherThanPrevious" }
  | { kind: "sumWithPreviousEquals", value: number }  // this number plus the previous slot's number
  | { kind: "mirrorMatch" }                           // 1<->5, 2<->4; slot 3 never
  | { kind: "adjacentSameNumber" }                    // the slot before or after holds the same number
  | { kind: "neighborhoodAverageAtLeast", value: number } // this number and its neighbours
  | { kind: "anotherSlotSameNumber" }
  | { kind: "noOtherSlotSameNumber" }
  | { kind: "highestNumber" }
  | { kind: "lowestNumber" }
  | { kind: "adjacentDiffersByOne" }
  | { kind: "appearsExactlyTwice" }
  | { kind: "allNumbersDifferent" }
  | { kind: "handHasRun", length: number }            // `length` consecutive values, in any order
  | { kind: "numberAboveAverage" }
  | { kind: "everyNthCast", n: number }
  | { kind: "enemyAtLeastHalfHp" }                    // the enemy has at least half its HP left
  | { kind: "enemyBelowHalfHp" }                      // the enemy has less than half its HP left
  | { kind: "chance", pValues: readonly [number, number, number] };

// What an "addDamagePer" action counts. Every unit is read from the hand, the slot's position or
// the stage; none of them looks at another slot's modifier.
export type CountUnit =
  | { kind: "handSpread" }                            // highest minus lowest number in the hand
  | { kind: "numbersAtLeast", value: number }         // numbers in the hand at or above value
  | { kind: "differenceFromPrevious" }                // |this number - previous slot's number|, 0 in slot 1
  | { kind: "slotPosition" }                          // 1 to 5
  | { kind: "castsMade" }                             // casts already finished in this stage
  | { kind: "goldPer", size: number }                 // whole multiples of `size` in the run's gold
  | { kind: "modifierDeckBelow", size: number }       // owned modifier cards under `size`
  | { kind: "numberDeckBelow", size: number };        // owned number cards under `size`

// Values are per modifier level: index 0 is level 1, index 2 is level 3. Every action changes
// only the damage of the slot that holds the modifier.
export type ModifierAction =
  | { kind: "addDamage", values: readonly [number, number, number] }
  | { kind: "mulDamage", values: readonly [number, number, number] }
  // values are added once for every unit counted
  | { kind: "addDamagePer", unit: CountUnit, values: readonly [number, number, number] }
  // the slot counts as the hand's highest number, then values are added
  | { kind: "mimicHighest", values: readonly [number, number, number] };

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

// Boss/elite rules. Each boss receives one rule when its stage starts.
export type StageRule =
  | { kind: "halfValueAbove", threshold: number }   // numbers above this count as half value
  | { kind: "silenceElement" }                      // element effects do not trigger
  | { kind: "armor", value: number }                // flat damage reduction per cast
  | { kind: "regeneration", heal: number }          // heals after a non-lethal cast
  | { kind: "halfFirstCast" }                       // first cast deals half damage
  | { kind: "sealedSlot", slot: number }            // this slot's modifier does nothing (0-based)
  | { kind: "reflection", damagePerDuplicate: number }
  | { kind: "fortified", reductionPercent: number }
  | { kind: "disruption" }                           // one random modifier slot is disabled per cast
  | { kind: "enrage", increasePerCastPercent: number, maxResistancePercent: number }
  | { kind: "evenHalved" }                           // even number cards count as half value
  | { kind: "shadowVeil" }                           // highest-damage slot is blocked; leftmost wins ties
  | { kind: "ancientWard", slot: number }            // slot damage blocked; modifier still activates
  | { kind: "chaos", numberReduction: number }       // one random number loses this much value per cast
  | { kind: "lastStand", hpThresholdPercent: number, damageReductionPercent: number }
  | { kind: "bloodPact", healPerActiveModifier: number }
  | { kind: "arcaneBarrier", elementReductionPercent: number }
  | { kind: "unstableMagic", bonusEvery: number, bonusMultiplier: number, penaltyMultiplier: number }
  | { kind: "punishment", uniqueBonus: number, repeatedPenalty: number }
  | { kind: "ironWill", maxMultiplier: number };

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

// Facts about the run that scoring needs and a StageState does not hold.
export type CastOptions = {
  gold?: number,          // the run's gold, for modifiers that count it (0 when left out)
};

export type SlotResult = {
  slot: number,           // 0-based
  number: number,         // effective number after half value and Mimic
  modifierName: string,
  level: ModifierLevel,
  damage: number,
  active: boolean,        // the modifier's condition fired
  sealed: boolean,        // the slot's modifier was sealed
  pending: boolean,       // a preview left out this modifier's chance effect (never true in a real cast)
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
