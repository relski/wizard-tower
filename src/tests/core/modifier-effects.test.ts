import { describe, expect, it } from "vitest";
import { previewCast, resolveCast } from "../../core/scoring";
import { MODIFIERS } from "../../data/cards/modifiers";
import { makeState, modifierHand, numberCards } from "./test-helpers";
import type { ModifierLevel, StageState } from "../../core/types";

// One test per modifier that changed or is new in the slot-only redesign. Every card here changes
// only its own slot, so each is checked as five copies of the same card over one hand.

type Setup = {
  levels?: readonly ModifierLevel[],
  stage?: Partial<StageState>,
  gold?: number,
};

function slotsOf(numbers: readonly number[], cardId: string, setup: Setup = {}) {
  const state = makeState({
    numbers: numberCards(numbers),
    modifiers: modifierHand(Array.from({ length: 5 }, () => cardId), setup.levels ?? []),
    ...setup.stage,
  });
  const options = setup.gold === undefined ? {} : { gold: setup.gold };

  return resolveCast(state, null, MODIFIERS, options).slots;
}

const damages = (numbers: readonly number[], cardId: string, setup: Setup = {}): number[] =>
  slotsOf(numbers, cardId, setup).map((slot) => slot.damage);

const actives = (numbers: readonly number[], cardId: string, setup: Setup = {}): boolean[] =>
  slotsOf(numbers, cardId, setup).map((slot) => slot.active);

const allLevels = (level: ModifierLevel): ModifierLevel[] => [level, level, level, level, level];

describe("multipliers only multiply the slot's number", () => {
  it("Pierce multiplies every number by 2, 2.5 and 3", () => {
    const numbers = [3, 4, 5, 6, 7];

    expect(damages(numbers, "pierce")).toEqual([6, 8, 10, 12, 14]);
    expect(damages(numbers, "pierce", { levels: allLevels(2) })).toEqual([7, 10, 12, 15, 17]);
    expect(damages(numbers, "pierce", { levels: allLevels(3) })).toEqual([9, 12, 15, 18, 21]);
  });

  it("Precision multiplies a 4 by 4, 5 and 6 and leaves other numbers alone", () => {
    const numbers = [4, 3, 4, 2, 1];

    expect(damages(numbers, "precision")).toEqual([16, 3, 16, 2, 1]);
    expect(damages(numbers, "precision", { levels: allLevels(3) })).toEqual([24, 3, 24, 2, 1]);
    expect(actives(numbers, "precision")).toEqual([true, false, true, false, false]);
  });
});

describe("Mimic", () => {
  it("counts as the highest number in the hand, then adds its bonus", () => {
    const numbers = [1, 2, 3, 4, 5];

    expect(damages(numbers, "mimic")).toEqual([7, 7, 7, 7, 7]);
    expect(damages(numbers, "mimic", { levels: allLevels(3) })).toEqual([11, 11, 11, 11, 11]);
    expect(slotsOf(numbers, "mimic").map((slot) => slot.number)).toEqual([5, 5, 5, 5, 5]);
  });

  it("counts the highest number at half value when a boss rule halves it", () => {
    const slots = slotsOf([1, 2, 3, 4, 5], "mimic", {
      stage: { rule: { kind: "halfValueAbove", threshold: 4 } },
    });

    // the 5 counts as 2, plus the level 1 bonus of 2
    expect(slots.map((slot) => slot.number)).toEqual([2, 2, 2, 2, 2]);
    expect(slots.map((slot) => slot.damage)).toEqual([4, 4, 4, 4, 4]);
  });

  it("does nothing in a sealed slot", () => {
    const slots = slotsOf([1, 2, 3, 4, 5], "mimic", {
      stage: { rule: { kind: "sealedSlot", slot: 0 } },
    });

    expect(slots[0]).toMatchObject({ damage: 1, number: 1, sealed: true });
    expect(slots[1]?.damage).toBe(7);
  });
});

describe("hand-wide per-count modifiers", () => {
  it("Spread adds a bonus for every point between the highest and lowest number", () => {
    expect(damages([1, 2, 3, 4, 7], "spread")).toEqual([13, 14, 15, 16, 19]);
    expect(damages([1, 2, 3, 4, 7], "spread", { levels: allLevels(3) })).toEqual([25, 26, 27, 28, 31]);
  });

  it("Spread shows as inactive when every number is the same", () => {
    expect(damages([3, 3, 3, 3, 3], "spread")).toEqual([3, 3, 3, 3, 3]);
    expect(actives([3, 3, 3, 3, 3], "spread")).toEqual([false, false, false, false, false]);
  });

  it("Heft adds a bonus for every number of 6 or higher in the hand", () => {
    expect(damages([6, 7, 2, 8, 1], "heft")).toEqual([18, 19, 14, 20, 13]);
    expect(damages([6, 7, 2, 8, 1], "heft", { levels: allLevels(3) })).toEqual([30, 31, 26, 32, 25]);
    expect(actives([1, 2, 3, 4, 5], "heft")).toEqual([false, false, false, false, false]);
  });

  it("Straight fires when the hand holds three consecutive values in any order", () => {
    expect(damages([5, 3, 4, 1, 1], "straight")).toEqual([17, 15, 16, 13, 13]);
    expect(damages([1, 2, 4, 5, 7], "straight")).toEqual([1, 2, 4, 5, 7]);
  });
});

describe("slot position and neighbor modifiers", () => {
  it("Climb adds a bonus for each step of the slot's position", () => {
    expect(damages([1, 1, 1, 1, 1], "climb")).toEqual([3, 5, 7, 9, 11]);
    expect(damages([1, 1, 1, 1, 1], "climb", { levels: allLevels(3) })).toEqual([5, 9, 13, 17, 21]);
  });

  it("Homecoming fires when the number equals its slot number", () => {
    expect(damages([1, 5, 3, 3, 5], "homecoming")).toEqual([17, 5, 19, 3, 21]);
  });

  it("Complement fires when the number and the previous slot's number add up to 8", () => {
    // slot 1 has no previous slot; 3+5 and 4+4 add up to 8, 5+4 and 4+2 do not
    expect(damages([3, 5, 4, 4, 2], "complement")).toEqual([3, 23, 4, 22, 2]);
  });

  it("Doublet fires when an adjacent slot holds the same number", () => {
    expect(damages([2, 2, 5, 3, 3], "doublet")).toEqual([26, 26, 5, 27, 27]);
  });

  it("Cluster fires when the number and its neighbors average 5 or more", () => {
    // an edge slot averages over the numbers it has; 7+6+2 averages exactly 5
    expect(damages([7, 6, 2, 1, 8], "cluster")).toEqual([19, 18, 2, 1, 8]);
  });

  it("Contrast adds a bonus for every point of difference from the previous slot", () => {
    expect(damages([2, 7, 7, 1, 4], "contrast")).toEqual([2, 17, 7, 13, 10]);
    expect(actives([2, 7, 7, 1, 4], "contrast")).toEqual([false, true, false, true, true]);
  });
});

describe("stage state modifiers", () => {
  const hand = [1, 2, 3, 4, 5];

  it("Finisher fires only while the enemy has less than half its HP left", () => {
    const at = (totalDamage: number) => damages(hand, "finisher", { stage: { targetHp: 100, totalDamage } });

    expect(at(0)).toEqual([1, 2, 3, 4, 5]);
    expect(at(50)).toEqual([1, 2, 3, 4, 5]);
    expect(at(51)).toEqual([22, 23, 24, 25, 26]);
  });

  it("Ambush fires only while the enemy has at least half its HP left", () => {
    const at = (totalDamage: number) => damages(hand, "ambush", { stage: { targetHp: 100, totalDamage } });

    expect(at(0)).toEqual([15, 16, 17, 18, 19]);
    expect(at(50)).toEqual([15, 16, 17, 18, 19]);
    expect(at(51)).toEqual([1, 2, 3, 4, 5]);
  });

  it("Austerity counts the modifier cards the run owns below 12", () => {
    // five in hand + three drawn + two discarded = 10 cards, so 2 below 12
    const ten = {
      modifierDrawPile: modifierHand(["amplify", "amplify", "amplify"]),
      modifierDiscardPile: modifierHand(["amplify", "amplify"]),
    };
    // five in hand + five drawn + two discarded = 12 cards
    const twelve = {
      modifierDrawPile: modifierHand(["amplify", "amplify", "amplify", "amplify", "amplify"]),
      modifierDiscardPile: modifierHand(["amplify", "amplify"]),
    };

    expect(damages([1, 1, 1, 1, 1], "austerity", { stage: ten })).toEqual([5, 5, 5, 5, 5]);
    expect(damages([1, 1, 1, 1, 1], "austerity", { stage: ten, levels: allLevels(3) })).toEqual([
      9, 9, 9, 9, 9,
    ]);
    expect(actives([1, 1, 1, 1, 1], "austerity", { stage: twelve })).toEqual([
      false, false, false, false, false,
    ]);
  });

  it("Pared Down counts the number cards the run owns below 16", () => {
    // five in hand + nine drawn = 14 cards, so 2 below 16
    const fourteen = { numberDrawPile: numberCards([1, 2, 3, 4, 5, 6, 7, 1, 2]) };
    const sixteen = { numberDrawPile: numberCards([1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4]) };

    expect(damages([1, 1, 1, 1, 1], "pared_down", { stage: fourteen })).toEqual([5, 5, 5, 5, 5]);
    expect(actives([1, 1, 1, 1, 1], "pared_down", { stage: sixteen })).toEqual([
      false, false, false, false, false,
    ]);
  });
});

describe("Hoard counts the run's gold", () => {
  const numbers = [1, 1, 1, 1, 1];

  it("adds a bonus for every 10 gold held", () => {
    expect(damages(numbers, "hoard", { gold: 25 })).toEqual([5, 5, 5, 5, 5]);
    expect(damages(numbers, "hoard", { gold: 25, levels: allLevels(3) })).toEqual([9, 9, 9, 9, 9]);
  });

  it("does nothing under 10 gold, or when no gold is passed", () => {
    expect(actives(numbers, "hoard", { gold: 9 })).toEqual([false, false, false, false, false]);
    expect(actives(numbers, "hoard")).toEqual([false, false, false, false, false]);
  });

  it("is counted in a preview as well", () => {
    const state = makeState({
      numbers: numberCards(numbers),
      modifiers: modifierHand(["hoard", "hoard", "hoard", "hoard", "hoard"]),
    });

    expect(previewCast(state, null, MODIFIERS, { gold: 30 }).slotTotal).toBe(35);
    expect(previewCast(state, null, MODIFIERS).slotTotal).toBe(5);
  });
});
