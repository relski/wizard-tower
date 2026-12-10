import { describe, expect, it } from "vitest";
import { createStartingModifierDeck } from "../../data/modifier-deck";
import { createStartingNumberDeck } from "../../data/number-deck";
import { CAST_SIZE } from "../../data/tuning";
import { fire } from "../../data/cards/elements";
import { MODIFIERS } from "../../data/cards/modifiers";
import { assignModifier, canFinalize, createStage, finalizeCast } from "../../core/round";
import { makeState, modifierHand, numberCards } from "./test-helpers";
import type { ModifierInstance, StageSetup } from "../../core/types";

const config: StageSetup = { name: "Test Goblin", hp: 150, casts: 4, rule: null };

describe("createStage", () => {
  it("deals five numbers and five modifiers from separate piles", () => {
    const stage = createStage(
      config,
      createStartingNumberDeck(),
      createStartingModifierDeck(1),
      123,
    );

    expect(stage.name).toBe("Test Goblin");
    expect(stage.status).toBe("ready");
    expect(stage.numbers).toHaveLength(CAST_SIZE);
    expect(stage.modifiers).toHaveLength(CAST_SIZE);
    expect(stage.numberDrawPile).toHaveLength(14 - CAST_SIZE);
    expect(stage.modifierDrawPile).toHaveLength(10 - CAST_SIZE);
    expect(stage.numberDiscardPile).toEqual([]);
    expect(stage.modifierDiscardPile).toEqual([]);
    expect(stage.assignments).toEqual([0, 1, 2, 3, 4]);
  });

  it("is repeatable for the same seed and leaves both decks untouched", () => {
    const numbers = createStartingNumberDeck();
    const modifiers = createStartingModifierDeck(1);
    const numberCopy = structuredClone(numbers);
    const modifierCopy = structuredClone(modifiers);

    const a = createStage(config, numbers, modifiers, 321);
    const b = createStage(config, numbers, modifiers, 321);

    expect(a).toEqual(b);
    expect(numbers).toEqual(numberCopy);
    expect(modifiers).toEqual(modifierCopy);
  });
});

describe("assignModifier", () => {
  it("swaps the chosen modifier with the one in the target slot", () => {
    const state = makeState();

    // modifier 4 (Crescendo) moves to slot 1, High Roller takes slot 5
    const next = assignModifier(state, 4, 0);

    expect(next.assignments).toEqual([4, 1, 2, 3, 0]);
  });

  it("returns the same state when the modifier is already in the slot", () => {
    const state = makeState();

    expect(assignModifier(state, 2, 2)).toBe(state);
  });

  it("throws for an unknown modifier or slot, or once the stage is over", () => {
    expect(() => assignModifier(makeState(), 9, 0)).toThrow();
    expect(() => assignModifier(makeState(), 0, 9)).toThrow();
    expect(() => assignModifier(makeState({ status: "cleared" }), 0, 1)).toThrow();
  });
});

describe("finalizeCast", () => {
  const referenceState = () =>
    makeState({
      ...makeState(),
      numbers: numberCards([6, 7, 4, 2, 5]),
      modifiers: modifierHand([
        "high_roller",
        "amplify",
        "pierce",
        "underdog",
        "crescendo",
      ]),
      numberDrawPile: numberCards([1, 2, 3, 4, 5]),
      numberDiscardPile: numberCards([6, 7]),
      modifierDrawPile: createStartingModifierDeck(1).slice(0, 5),
      modifierDiscardPile: createStartingModifierDeck(1).slice(5),
      targetHp: 1000,
    });

  it("scores the cast, discards both hands and deals the next hand", () => {
    const result = finalizeCast(referenceState(), fire, MODIFIERS);
    const next = result.nextState;

    expect(result.score).toBe(95);
    expect(next.totalDamage).toBe(95);
    expect(next.castsRemaining).toBe(3);
    expect(next.castNumber).toBe(2);
    expect(next.status).toBe("ready");
    expect(next.numbers).toHaveLength(CAST_SIZE);
    expect(next.modifiers).toHaveLength(CAST_SIZE);
    expect(next.numberDiscardPile.length).toBeGreaterThan(0);
    expect(next.stacks).toEqual({ burn: 1 });
  });

  it("clears the stage and empties the hands", () => {
    const state = { ...referenceState(), targetHp: 95 };
    const result = finalizeCast(state, fire, MODIFIERS);

    expect(result.nextState.status).toBe("cleared");
    expect(result.nextState.numbers).toEqual([]);
    expect(result.nextState.modifiers).toEqual([]);
    expect(result.nextState.assignments).toEqual([]);
  });

  it("fails the stage on the last cast when the target is not met", () => {
    const state = { ...referenceState(), castsRemaining: 1, targetHp: 1000 };
    const result = finalizeCast(state, fire, MODIFIERS);

    expect(result.nextState.status).toBe("failed");
    expect(result.nextState.castsRemaining).toBe(0);
    expect(result.nextState.numbers).toEqual([]);
  });

  it("regeneration heals after a cast that does not end the stage", () => {
    const state = { ...referenceState(), rule: { kind: "regeneration", heal: 30 } as const };
    const result = finalizeCast(state, fire, MODIFIERS);

    expect(result.nextState.totalDamage).toBe(65);
    expect(result.trace.at(-1)?.description).toBe("heals 30 HP");
  });

  it("does not heal a cast that clears the stage", () => {
    const state = {
      ...referenceState(),
      targetHp: 95,
      rule: { kind: "regeneration", heal: 30 } as const,
    };

    expect(finalizeCast(state, fire, MODIFIERS).nextState.totalDamage).toBe(95);
  });

  it("passes the run's gold on to the modifiers that count it", () => {
    const state = makeState({
      numbers: numberCards([1, 1, 1, 1, 1]),
      modifiers: modifierHand(["hoard", "hoard", "hoard", "hoard", "hoard"]),
      targetHp: 1000,
    });

    // 30 gold is three tens, +2 each at level 1: 5 × (1 + 6)
    expect(finalizeCast(state, null, MODIFIERS, { gold: 30 }).score).toBe(35);
    expect(finalizeCast(state, null, MODIFIERS).score).toBe(5);
  });

  it("does not mutate the input state", () => {
    const state = referenceState();
    const before = structuredClone(state);

    finalizeCast(state, fire, MODIFIERS);

    expect(state).toEqual(before);
  });

  it("rejects an incomplete hand or a non-permutation assignment", () => {
    expect(() => finalizeCast(makeState({ numbers: [] }), null, MODIFIERS)).toThrow();
    expect(() =>
      finalizeCast(makeState({ assignments: [0, 0, 1, 2, 3] }), null, MODIFIERS),
    ).toThrow();
  });
});

describe("independent deck cycling", () => {
  it("reshuffles only the number deck when the modifier deck has cards left", () => {
    const modifiers: ModifierInstance[] = createStartingModifierDeck(1);
    const state = makeState({
      numberDrawPile: [],
      numberDiscardPile: numberCards([1, 2, 3, 4, 5]),
      modifierDrawPile: modifiers.slice(5),
      modifierDiscardPile: modifiers.slice(0, 5),
      targetHp: 1000,
    });
    const next = finalizeCast(state, null, MODIFIERS).nextState;

    // the number deck reshuffled its discard; the modifier deck drew normally
    expect(next.numberDrawPile).toHaveLength(5);
    expect(next.numberDiscardPile).toEqual([]);
    expect(next.numbers).toHaveLength(5);
    expect(next.modifierDrawPile).toHaveLength(0);
    expect(next.modifierDiscardPile).toHaveLength(10);
  });
});

describe("canFinalize", () => {
  it("requires a ready stage with a full hand and a permutation", () => {
    expect(canFinalize(makeState())).toBe(true);
    expect(canFinalize(makeState({ assignments: [0, 1, 2, 3, 3] }))).toBe(false);
    expect(canFinalize(makeState({ castsRemaining: 0 }))).toBe(false);
    expect(canFinalize(makeState({ status: "failed" }))).toBe(false);
  });
});
