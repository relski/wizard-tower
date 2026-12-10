import { CAST_SIZE } from "../data/tuning";
import { dealCast } from "./deck";
import { shuffle } from "./rng";
import { resolveCast } from "./scoring";
import type {
  CastOptions,
  CastResult,
  ElementDefinition,
  ModifierDefinition,
  ModifierInstance,
  NumberCard,
  StageSetup,
  StageState,
  StageStatus,
  TraceStep,
} from "./types";

// Builds a fresh stage. Each owned deck is shuffled on its own, then both hands are dealt.
export function createStage(
  config: StageSetup,
  numberDeck: readonly NumberCard[],
  modifierDeck: readonly ModifierInstance[],
  seed: number,
): StageState {
  const numbers = shuffle(numberDeck, seed);
  const modifiers = shuffle(modifierDeck, numbers.seed);
  const numberHand = dealCast(numbers.cards, [], modifiers.seed);
  const modifierHand = dealCast(modifiers.cards, [], numberHand.seed);

  return {
    name: config.name,
    rule: config.rule,
    targetHp: config.hp,
    castsRemaining: config.casts,
    castNumber: 1,
    totalDamage: 0,
    numberDrawPile: numberHand.drawPile,
    numberDiscardPile: [],
    modifierDrawPile: modifierHand.drawPile,
    modifierDiscardPile: [],
    numbers: numberHand.hand,
    modifiers: modifierHand.hand,
    assignments: [0, 1, 2, 3, 4],
    stacks: {},
    status: "ready",
    seed: modifierHand.seed,
  };
}

function isOver(state: StageState): boolean {
  return state.status === "cleared" || state.status === "failed";
}

// Moves the modifier currently in `modifierIndex` to `slotIndex`, swapping with the modifier that
// was assigned there. Assignments always stay a permutation of 0-4.
export function assignModifier(state: StageState, modifierIndex: number, slotIndex: number): StageState {
  if (isOver(state)) {
    throw new Error("Cannot assign: the stage is over");
  }

  if (
    !Number.isInteger(modifierIndex) ||
    modifierIndex < 0 ||
    modifierIndex >= state.modifiers.length
  ) {
    throw new Error(`There is no modifier ${modifierIndex} in the hand`);
  }

  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= CAST_SIZE) {
    throw new Error(`There is no slot ${slotIndex}`);
  }

  const fromSlot = state.assignments.indexOf(modifierIndex);

  if (fromSlot === -1) {
    throw new Error(`Modifier ${modifierIndex} is not assigned to a slot`);
  }

  if (fromSlot === slotIndex) {
    return state;
  }

  const assignments = [...state.assignments];

  [assignments[fromSlot], assignments[slotIndex]] = [
    assignments[slotIndex] as number,
    assignments[fromSlot] as number,
  ];

  return { ...state, assignments };
}

// A cast can be finalized only when the stage is ready, both hands are full and the assignments
// are a permutation of 0-4.
export function canFinalize(state: StageState): boolean {
  if (isOver(state) || state.castsRemaining <= 0) {
    return false;
  }

  if (state.numbers.length !== CAST_SIZE || state.modifiers.length !== CAST_SIZE) {
    return false;
  }

  const seen = new Set(state.assignments);

  return (
    state.assignments.length === CAST_SIZE &&
    seen.size === CAST_SIZE &&
    state.assignments.every((index) => Number.isInteger(index) && index >= 0 && index < CAST_SIZE)
  );
}

// Finalizes a cast: scores it, does the stage bookkeeping, and deals the next hand if the stage
// continues. It is the only place that changes castsRemaining and castNumber. `options` carries
// run facts that scoring needs and the stage does not hold (the run's gold).
export function finalizeCast(
  state: StageState,
  element: ElementDefinition | null,
  definitions: readonly ModifierDefinition[],
  options: CastOptions = {},
): CastResult {
  if (!canFinalize(state)) {
    throw new Error("Cannot finalize this cast");
  }

  const result = resolveCast(state, element, definitions, options);
  let totalDamage = state.totalDamage + result.score;
  const castsRemaining = Math.max(0, state.castsRemaining - 1);
  let trace = result.trace;
  let status: StageStatus = "ready";

  if (totalDamage >= state.targetHp) {
    status = "cleared";
  } else if (castsRemaining <= 0) {
    status = "failed";
  }

  // Healing boss rules resolve after a non-lethal cast. They cannot undo a kill or revive a boss.
  if (status === "ready") {
    const healingRule = state.rule;
    const healing = healingRule?.kind === "regeneration"
      ? healingRule.heal
      : healingRule?.kind === "bloodPact"
        ? result.slots.filter((slot) => slot.active).length * healingRule.healPerActiveModifier
        : 0;
    const healed = Math.min(totalDamage, Math.max(0, healing));

    totalDamage -= healed;

    if (healed > 0) {
      const step: TraceStep = {
        source: "Boss rule",
        description: healingRule?.kind === "bloodPact"
          ? `blood pact heals ${healed} HP from activated modifiers`
          : `heals ${healed} HP`,
        total: totalDamage,
      };

      trace = [...trace, step];
    }
  }

  const numberDiscardPile = [...state.numberDiscardPile, ...state.numbers];
  const modifierDiscardPile = [...state.modifierDiscardPile, ...state.modifiers];

  if (status !== "ready") {
    return {
      ...result,
      trace,
      nextState: {
        ...result.nextState,
        totalDamage,
        castsRemaining,
        castNumber: state.castNumber + 1,
        numberDiscardPile,
        modifierDiscardPile,
        numbers: [],
        modifiers: [],
        assignments: [],
        status,
      },
    };
  }

  const numberHand = dealCast(
    state.numberDrawPile,
    numberDiscardPile,
    result.nextState.seed,
  );
  const modifierHand = dealCast(
    state.modifierDrawPile,
    modifierDiscardPile,
    numberHand.seed,
  );

  return {
    ...result,
    trace,
    nextState: {
      ...result.nextState,
      totalDamage,
      castsRemaining,
      castNumber: state.castNumber + 1,
      numberDrawPile: numberHand.drawPile,
      numberDiscardPile: numberHand.discardPile,
      modifierDrawPile: modifierHand.drawPile,
      modifierDiscardPile: modifierHand.discardPile,
      numbers: numberHand.hand,
      modifiers: modifierHand.hand,
      assignments: [0, 1, 2, 3, 4],
      status,
      seed: modifierHand.seed,
    },
  };
}
