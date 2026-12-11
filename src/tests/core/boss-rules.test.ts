import { describe, expect, it } from "vitest";
import { fire } from "../../data/cards/elements";
import { BOSS_RULES } from "../../data/stages/bosses";
import { MODIFIERS } from "../../data/cards/modifiers";
import { finalizeCast } from "../../core/round";
import { previewCast, resolveCast } from "../../core/scoring";
import { makeState, modifierHand, numberCards } from "./test-helpers";
import type { ModifierDefinition } from "../../core/types";

// A plain always-active +4 card. The boss-rule tests want a known, unconditional amount of slot
// damage, so they use this local fixture instead of a real modifier with its own condition.
const steady: ModifierDefinition = {
  id: "steady",
  name: "Steady",
  type: "modifier",
  effects: [
    {
      condition: { kind: "always" },
      action: { kind: "addDamage", values: [4, 6, 8] },
      text: "+{v} damage",
    },
  ],
};

const DEFINITIONS = [...MODIFIERS, steady];

const steadyHand = (numbers: number[]) => makeState({
  numbers: numberCards(numbers),
  modifiers: modifierHand(["steady", "steady", "steady", "steady", "steady"]),
});

describe("boss rule pool", () => {
  it("contains the nineteen active rules and leaves Silenced Element out for now", () => {
    expect(BOSS_RULES).toHaveLength(19);
    expect(BOSS_RULES.map((rule) => rule.kind)).not.toContain("silenceElement");
    expect(BOSS_RULES.map((rule) => rule.kind)).toEqual(expect.arrayContaining([
      "halfValueAbove", "armor", "regeneration", "halfFirstCast", "sealedSlot",
      "reflection", "fortified", "disruption", "enrage", "evenHalved", "shadowVeil",
      "ancientWard", "chaos", "lastStand", "bloodPact", "arcaneBarrier", "unstableMagic",
      "punishment", "ironWill",
    ]));
  });
});

describe("additional boss rules", () => {
  it("Reflection removes damage for duplicate numbers after the first copy", () => {
    const state = {
      ...steadyHand([1, 1, 2, 3, 3]),
      rule: { kind: "reflection", damagePerDuplicate: 5 } as const,
    };

    // Thirty slot damage minus two duplicates at five damage each.
    expect(resolveCast(state, null, DEFINITIONS).score).toBe(20);
  });

  it("Fortified reduces the final cast damage by its percentage", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      rule: { kind: "fortified", reductionPercent: 10 } as const,
    };

    // The five slots total 35; 10% reduction rounds down to 31.
    expect(resolveCast(state, null, DEFINITIONS).score).toBe(31);
  });

  it("Disruption disables one seeded modifier slot and preview predicts the same slot", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      rule: { kind: "disruption" } as const,
    };
    const preview = previewCast(state, null, DEFINITIONS);
    const result = resolveCast(state, null, DEFINITIONS);

    expect(result.slots.filter((slot) => slot.sealed)).toHaveLength(1);
    expect(preview.slots.map((slot) => slot.sealed)).toEqual(result.slots.map((slot) => slot.sealed));
    expect(result.score).toBe(31);
    expect(state.seed).not.toBe(result.nextState.seed);
  });

  it("Enrage gains 10 percentage points of resistance after each cast, up to its cap", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      castNumber: 2,
      rule: { kind: "enrage", increasePerCastPercent: 10, maxResistancePercent: 50 } as const,
    };

    expect(resolveCast(state, null, DEFINITIONS).score).toBe(31);
    expect(resolveCast({ ...state, castNumber: 8 }, null, DEFINITIONS).score).toBe(17);
  });

  it("Frozen Core halves even numbers before modifier effects", () => {
    const state = {
      ...steadyHand([2, 4, 6, 8, 10]),
      rule: { kind: "evenHalved" } as const,
    };

    expect(resolveCast(state, null, DEFINITIONS).score).toBe(35);
    expect(resolveCast(state, null, DEFINITIONS).slots.map((slot) => slot.number)).toEqual([1, 2, 3, 4, 5]);
  });

  it("Shadow Veil blocks the leftmost highest-damage slot", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      rule: { kind: "shadowVeil" } as const,
    };
    const result = resolveCast(state, null, DEFINITIONS);

    expect(result.score).toBe(26);
    expect(result.slots.map((slot) => slot.damage)).toEqual([5, 6, 7, 8, 0]);
  });

  it("Ancient Ward blocks first-slot damage without suppressing its modifier", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      rule: { kind: "ancientWard", slot: 0 } as const,
    };
    const result = resolveCast(state, null, DEFINITIONS);

    expect(result.score).toBe(30);
    expect(result.slots[0]?.damage).toBe(0);
    expect(result.slots[0]?.active).toBe(true);
    expect(result.slots[0]?.sealed).toBe(false);
  });

  it("Chaos reduces one seeded number by two and the preview predicts the same result", () => {
    const state = {
      ...steadyHand([5, 5, 5, 5, 5]),
      rule: { kind: "chaos", numberReduction: 2 } as const,
    };
    const preview = previewCast(state, null, DEFINITIONS);
    const result = resolveCast(state, null, DEFINITIONS);

    expect(result.score).toBe(43);
    expect(preview.total).toBe(result.score);
    expect(preview.slots.map((slot) => slot.number)).toEqual(result.slots.map((slot) => slot.number));
  });

  it("Last Stand reduces damage only while the boss is above its HP threshold", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      targetHp: 1000,
      rule: { kind: "lastStand", hpThresholdPercent: 50, damageReductionPercent: 50 } as const,
    };

    expect(resolveCast(state, null, DEFINITIONS).score).toBe(17);
    expect(resolveCast({ ...state, totalDamage: 500 }, null, DEFINITIONS).score).toBe(35);
  });

  it("Arcane Barrier halves the element bonus, not the slot total", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      rule: { kind: "arcaneBarrier", elementReductionPercent: 50 } as const,
    };
    const preview = previewCast(state, fire, DEFINITIONS);

    // Slots total 35; Fire adds 25, of which 12 is removed (floor(25 / 2)).
    expect(preview.slotTotal).toBe(35);
    expect(preview.elementBonus).toBe(25);
    expect(preview.ruleAdjustment).toBe(-12);
    expect(preview.total).toBe(48);
  });

  it("Unstable Magic weakens normal casts and doubles every third cast", () => {
    const state = {
      ...steadyHand([1, 2, 3, 4, 5]),
      rule: { kind: "unstableMagic", bonusEvery: 3, bonusMultiplier: 2, penaltyMultiplier: 0.75 } as const,
    };

    expect(resolveCast(state, null, DEFINITIONS).score).toBe(26);
    expect(resolveCast({ ...state, castNumber: 3 }, null, DEFINITIONS).score).toBe(70);
  });

  it("Punishment rewards unique numbers and reduces damage from repeated numbers", () => {
    const state = {
      ...steadyHand([1, 1, 2, 3, 3]),
      rule: { kind: "punishment", uniqueBonus: 5, repeatedPenalty: 5 } as const,
    };

    expect(resolveCast(state, null, DEFINITIONS).score).toBe(15);
  });

  it("Iron Will caps cumulative modifier multipliers per slot", () => {
    const multiplier: ModifierDefinition = {
      id: "triple",
      name: "Triple",
      type: "modifier",
      effects: [{
        condition: { kind: "always" },
        action: { kind: "mulDamage", values: [3, 3, 3] },
        text: "×{v}",
      }],
    };
    const state = makeState({
      numbers: numberCards([2, 2, 2, 2, 2]),
      modifiers: modifierHand(["triple", "triple", "triple", "triple", "triple"]),
      rule: { kind: "ironWill", maxMultiplier: 1.5 } as const,
    });
    const result = resolveCast(state, null, [multiplier]);

    expect(result.score).toBe(15);
    expect(result.slots.map((slot) => slot.damage)).toEqual([3, 3, 3, 3, 3]);
  });
});

describe("Blood Pact", () => {
  it("heals once per modifier that activated after a non-lethal cast", () => {
    const quiet: ModifierDefinition = {
      id: "quiet",
      name: "Quiet",
      type: "modifier",
      effects: [],
    };
    const state = makeState({
      numbers: numberCards([6, 7, 4, 2, 5]),
      modifiers: modifierHand(["steady", "steady", "quiet", "quiet", "quiet"]),
      targetHp: 1000,
      rule: { kind: "bloodPact", healPerActiveModifier: 10 } as const,
    });
    const result = finalizeCast(state, null, [...DEFINITIONS, quiet]);

    expect(result.score).toBe(32);
    expect(result.nextState.totalDamage).toBe(12);
    expect(result.trace.at(-1)?.description).toBe("blood pact heals 20 HP from activated modifiers");
  });
});
