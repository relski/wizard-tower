import type { ModifierInstance, ModifierLevel, NumberCard, StageState } from "../../core/types";

// shared helpers for tests only

export function numberCards(values: readonly number[]): NumberCard[] {
  return values.map((value) => ({ kind: "number", value }));
}

export function modifierHand(
  cardIds: readonly string[],
  levels: readonly ModifierLevel[] = [],
): ModifierInstance[] {
  return cardIds.map((cardId, index) => ({
    instanceId: `i${index}`,
    cardId,
    level: levels[index] ?? 1,
  }));
}

export function makeState(overrides: Partial<StageState> = {}): StageState {
  return {
    name: "Test Enemy",
    rule: null,
    targetHp: 500,
    castsRemaining: 4,
    castNumber: 1,
    totalDamage: 0,
    numberDrawPile: [],
    numberDiscardPile: [],
    modifierDrawPile: [],
    modifierDiscardPile: [],
    numbers: numberCards([1, 2, 3, 4, 5]),
    modifiers: modifierHand(["amplify", "pierce", "high_roller", "underdog", "crescendo"]),
    assignments: [0, 1, 2, 3, 4],
    stacks: {},
    status: "ready",
    seed: 1,
    ...overrides,
  };
}
