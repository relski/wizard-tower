import { describe, expect, it } from "vitest";
import { MODIFIERS } from "../../data/cards/modifiers";
import { fire, ice, lightning, earth } from "../../data/cards/elements";
import { previewCast, resolveCast } from "../../core/scoring";
import { makeState, modifierHand, numberCards } from "./test-helpers";
import type { ModifierDefinition } from "../../core/types";

const referenceCast1 = () =>
  makeState({
    numbers: numberCards([6, 7, 4, 2, 5]),
    modifiers: modifierHand([
      "high_roller",
      "amplify",
      "pierce",
      "underdog",
      "crescendo",
    ]),
  });

describe("resolveCast: reference casts", () => {
  it("scores cast 1 as 95 and gains a burn stack", () => {
    const result = resolveCast(referenceCast1(), fire, MODIFIERS);

    expect(result.score).toBe(95);
    expect(result.slots.map((slot) => slot.damage)).toEqual([16, 13, 8, 16, 17]);
    expect(result.nextState.stacks).toEqual({ burn: 1 });
  });

  it("scores cast 2 with one burn stack as 106", () => {
    const state = makeState({
      castNumber: 2,
      stacks: { burn: 1 },
      numbers: numberCards([1, 1, 8, 3, 6]),
      modifiers: modifierHand([
        "underdog",
        "pair_bond",
        "high_roller",
        "amplify",
        "pierce",
      ]),
    });

    expect(resolveCast(state, fire, MODIFIERS).score).toBe(106);
  });

  it("scores 81 when Underdog and Crescendo swap, proving the assignment matters", () => {
    const state = makeState({
      numbers: numberCards([6, 7, 4, 2, 5]),
      modifiers: modifierHand([
        "high_roller",
        "amplify",
        "pierce",
        "crescendo",
        "underdog",
      ]),
    });

    expect(resolveCast(state, fire, MODIFIERS).score).toBe(81);
  });

  it("scores 85 when slot 1 is sealed", () => {
    const state = makeState({
      ...referenceCast1(),
      rule: { kind: "sealedSlot", slot: 0 },
    });
    const result = resolveCast(state, fire, MODIFIERS);

    expect(result.score).toBe(85);
    expect(result.slots[0]?.sealed).toBe(true);
    expect(result.slots[0]?.damage).toBe(6);
  });

  it("scores 78 with half value above 5", () => {
    const state = makeState({
      ...referenceCast1(),
      rule: { kind: "halfValueAbove", threshold: 5 },
    });
    const result = resolveCast(state, fire, MODIFIERS);

    // the 6 and the 7 become 3 and 3: High Roller no longer fires, and Amplify adds to the 3
    expect(result.slots.map((slot) => slot.number)).toEqual([3, 3, 4, 2, 5]);
    expect(result.slots.map((slot) => slot.damage)).toEqual([3, 9, 8, 16, 17]);
    expect(result.score).toBe(78);
  });
});

describe("resolveCast: element effects", () => {
  it("applies the element once after the five-slot sum", () => {
    const result = resolveCast(referenceCast1(), fire, MODIFIERS);

    // the five slots total 70 before Fire's +25
    expect(result.trace.find((step) => step.source === "Fire")?.total).toBe(95);
  });

  it("silences the element and gains no stack", () => {
    const state = makeState({ ...referenceCast1(), rule: { kind: "silenceElement" } });
    const result = resolveCast(state, fire, MODIFIERS);

    expect(result.score).toBe(70);
    expect(result.nextState.stacks).toEqual({});
  });

  it("Ice multiplies every second cast after its flat bonus", () => {
    const state = makeState({
      castNumber: 2,
      numbers: numberCards([5, 5, 5, 5, 5]),
      modifiers: modifierHand(["amplify", "amplify", "amplify", "amplify", "amplify"]),
    });

    // 11 per slot = 55, Ice +15 = 70, ×2.5 = 175
    expect(resolveCast(state, ice, MODIFIERS).score).toBe(175);
  });

  it("Earth counts numbers 1 to 3 in the five-number hand", () => {
    const state = makeState({
      numbers: numberCards([1, 2, 3, 4, 5]),
      modifiers: modifierHand(["amplify", "amplify", "amplify", "amplify", "amplify"]),
    });

    // 45 across the slots, Earth +20, then +20 for each of 1, 2 and 3 = 125
    expect(resolveCast(state, earth, MODIFIERS).score).toBe(125);
  });

  it("Lightning's chance effect is left out of a preview", () => {
    const state = makeState({ seed: 99 });
    const preview = previewCast(state, lightning, MODIFIERS);

    expect(preview.chancePending).toBe(true);
    expect(state.seed).toBe(99);
  });
});

describe("resolveCast: boss rules", () => {
  it("armor takes damage after the slots and the element", () => {
    const state = makeState({
      rule: { kind: "armor", value: 20 },
      numbers: numberCards([5, 5, 5, 5, 5]),
      modifiers: modifierHand(["amplify", "amplify", "amplify", "amplify", "amplify"]),
    });
    const result = resolveCast(state, null, MODIFIERS);

    // 5 × 11 = 55, armor takes 20
    expect(result.score).toBe(35);
    expect(result.trace.at(-1)?.description).toBe("armor takes 20");
  });

  it("armor never takes more than the damage dealt", () => {
    const state = makeState({
      rule: { kind: "armor", value: 500 },
      numbers: numberCards([1, 1, 1, 1, 1]),
      modifiers: modifierHand(["amplify", "amplify", "amplify", "amplify", "amplify"]),
    });

    expect(resolveCast(state, null, MODIFIERS).score).toBe(0);
  });

  it("half first cast halves only cast 1", () => {
    const first = makeState({ ...referenceCast1(), rule: { kind: "halfFirstCast" } });
    const second = makeState({
      ...referenceCast1(),
      castNumber: 2,
      rule: { kind: "halfFirstCast" },
    });

    expect(resolveCast(first, fire, MODIFIERS).score).toBe(47);
    expect(resolveCast(second, fire, MODIFIERS).score).toBe(95);
  });
});

describe("resolveCast: modifier conditions", () => {
  const chance = (p: number): ModifierDefinition => ({
    id: `chance_${p}`,
    name: "Chance",
    type: "modifier",
    effects: [
      {
        condition: { kind: "chance", pValues: [p, p, p] },
        action: { kind: "addDamage", values: [10, 10, 10] },
        text: "+{v}",
      },
    ],
  });

  it("fires a chance effect at p=1 and never at p=0", () => {
    const lucky = Array.from({ length: 5 }, () => chance(1));
    const unlucky = Array.from({ length: 5 }, () => chance(0));
    const stateFor = (id: string) =>
      makeState({
        numbers: numberCards([1, 1, 1, 1, 1]),
        modifiers: modifierHand([id, id, id, id, id]),
      });

    expect(resolveCast(stateFor("chance_1"), null, lucky).score).toBe(55);
    expect(resolveCast(stateFor("chance_0"), null, unlucky).score).toBe(5);
  });

  it("uses the instance level for a chance condition", () => {
    const definition: ModifierDefinition = {
      id: "level_chance",
      name: "Level Chance",
      type: "modifier",
      effects: [
        {
          condition: { kind: "chance", pValues: [0, 0, 1] },
          action: { kind: "addDamage", values: [10, 10, 10] },
          text: "+{v}",
        },
      ],
    };
    const state = makeState({
      modifiers: modifierHand(
        ["level_chance", "level_chance", "level_chance", "level_chance", "level_chance"],
        [3, 3, 3, 3, 3],
      ),
      numbers: numberCards([1, 1, 1, 1, 1]),
    });

    const result = resolveCast(state, null, [definition]);

    // level 3 has a 100% chance, so every slot fires
    expect(result.slots.every((slot) => slot.active)).toBe(true);
    expect(result.score).toBe(55);
  });

  it("marks a chance card as pending in a preview, but never in a real cast", () => {
    const state = makeState({
      numbers: numberCards([1, 2, 3, 4, 5]),
      modifiers: modifierHand(["critical", "amplify", "amplify", "amplify", "amplify"]),
    });
    const preview = previewCast(state, null, MODIFIERS);
    const cast = resolveCast(state, null, MODIFIERS);

    expect(preview.slots[0]).toMatchObject({ active: false, pending: true, damage: 1 });
    expect(preview.slots[1]).toMatchObject({ active: true, pending: false });
    expect(cast.slots.every((slot) => !slot.pending)).toBe(true);
  });

  it("fires everyNthCast on the matching cast", () => {
    const state = makeState({
      castNumber: 2,
      modifiers: modifierHand(["pulse", "pulse", "pulse", "pulse", "pulse"]),
    });

    // numbers 1..5 sum to 15, and every 2nd cast each of the five level-1 Pulses adds 18
    expect(resolveCast(state, null, MODIFIERS).score).toBe(105);
  });

  it("Warmup adds a bonus for every cast already made, and nothing on cast 1", () => {
    const state = makeState({
      numbers: numberCards([1, 2, 3, 4, 5]),
      modifiers: modifierHand(["warmup", "warmup", "warmup", "warmup", "warmup"]),
    });

    // cast 1: nothing made yet. cast 3: two casts made, +8 per slot at level 1
    expect(resolveCast(state, null, MODIFIERS).score).toBe(15);
    expect(resolveCast({ ...state, castNumber: 3 }, null, MODIFIERS).score).toBe(55);
  });

  it("Mimic makes the slot count as the hand's highest number", () => {
    const state = makeState({
      numbers: numberCards([1, 2, 3, 4, 5]),
      modifiers: modifierHand(["mimic", "mimic", "mimic", "mimic", "mimic"]),
    });

    // each slot counts as the 5, plus 2 at level 1
    expect(resolveCast(state, null, MODIFIERS).score).toBe(35);
  });

  it("does not mutate the input state", () => {
    const state = makeState();
    const before = structuredClone(state);

    resolveCast(state, fire, MODIFIERS);

    expect(state).toEqual(before);
  });

  it("throws when the hand is incomplete", () => {
    expect(() => resolveCast(makeState({ numbers: [] }), null, MODIFIERS)).toThrow();
  });
});

describe("previewCast: breakdown", () => {
  it("splits cast 1 into the slot total and the element's bonus", () => {
    const preview = previewCast(referenceCast1(), fire, MODIFIERS);

    expect(preview.total).toBe(95);
    expect(preview.slotTotal).toBe(70);
    expect(preview.elementBonus).toBe(25);
    expect(preview.ruleAdjustment).toBe(0);
  });

  it("gives the element no bonus when a boss rule silences it", () => {
    const state = makeState({ ...referenceCast1(), rule: { kind: "silenceElement" } });
    const preview = previewCast(state, fire, MODIFIERS);

    expect(preview.slotTotal).toBe(70);
    expect(preview.elementBonus).toBe(0);
    expect(preview.total).toBe(70);
  });

  it("reports what armor and half first cast take after the element", () => {
    const armor = previewCast(
      makeState({ ...referenceCast1(), rule: { kind: "armor", value: 20 } }),
      fire,
      MODIFIERS,
    );
    const half = previewCast(
      makeState({ ...referenceCast1(), rule: { kind: "halfFirstCast" } }),
      fire,
      MODIFIERS,
    );

    // 70 + 25 = 95, then armor takes 20 and halving takes 48
    expect(armor.elementBonus).toBe(25);
    expect(armor.ruleAdjustment).toBe(-20);
    expect(armor.total).toBe(75);
    expect(half.ruleAdjustment).toBe(-48);
    expect(half.total).toBe(47);
  });

  it("adds up: slot total, element bonus and rule adjustment make the total", () => {
    const state = makeState({ ...referenceCast1(), rule: { kind: "armor", value: 20 } });
    const preview = previewCast(state, earth, MODIFIERS);

    expect(preview.slotTotal + preview.elementBonus + preview.ruleAdjustment).toBe(preview.total);
  });
});
