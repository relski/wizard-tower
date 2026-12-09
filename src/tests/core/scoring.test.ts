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
  it("scores cast 1 as 92 and gains a burn stack", () => {
    const result = resolveCast(referenceCast1(), fire, MODIFIERS);

    expect(result.score).toBe(92);
    expect(result.slots.map((slot) => slot.damage)).toEqual([16, 13, 5, 16, 17]);
    expect(result.nextState.stacks).toEqual({ burn: 1 });
  });

  it("scores cast 2 with one burn stack as 93", () => {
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

    expect(resolveCast(state, fire, MODIFIERS).score).toBe(93);
  });

  it("scores 78 when Underdog and Crescendo swap, proving the assignment matters", () => {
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

    expect(resolveCast(state, fire, MODIFIERS).score).toBe(78);
  });

  it("scores 82 when slot 1 is sealed", () => {
    const state = makeState({
      ...referenceCast1(),
      rule: { kind: "sealedSlot", slot: 0 },
    });
    const result = resolveCast(state, fire, MODIFIERS);

    expect(result.score).toBe(82);
    expect(result.slots[0]?.sealed).toBe(true);
    expect(result.slots[0]?.damage).toBe(6);
  });

  it("scores 75 with half value above 5", () => {
    const state = makeState({
      numbers: numberCards([3, 3, 4, 2, 5]),
      modifiers: modifierHand([
        "high_roller",
        "amplify",
        "pierce",
        "underdog",
        "crescendo",
      ]),
      rule: { kind: "halfValueAbove", threshold: 5 },
    });

    expect(resolveCast(state, fire, MODIFIERS).score).toBe(75);
  });
});

describe("resolveCast: element effects", () => {
  it("applies the element once after the five-slot sum", () => {
    const result = resolveCast(referenceCast1(), fire, MODIFIERS);

    // the five slots total 67 before Fire's +25
    expect(result.trace.find((step) => step.source === "Fire")?.total).toBe(92);
  });

  it("silences the element and gains no stack", () => {
    const state = makeState({ ...referenceCast1(), rule: { kind: "silenceElement" } });
    const result = resolveCast(state, fire, MODIFIERS);

    expect(result.score).toBe(67);
    expect(result.nextState.stacks).toEqual({});
  });

  it("Ice multiplies every second cast after its flat bonus", () => {
    const state = makeState({
      castNumber: 2,
      numbers: numberCards([5, 5, 5, 5, 5]),
      modifiers: modifierHand(["steady", "steady", "steady", "steady", "steady"]),
    });

    // 9 per slot = 45, Ice +15 = 60, ×3 = 180
    expect(resolveCast(state, ice, MODIFIERS).score).toBe(180);
  });

  it("Earth counts numbers 1 to 3 in the five-number hand", () => {
    const state = makeState({
      numbers: numberCards([1, 2, 3, 4, 5]),
      modifiers: modifierHand(["steady", "steady", "steady", "steady", "steady"]),
    });

    // 35 across the slots, Earth +20, then +5 for each of 1, 2 and 3 = 70
    expect(resolveCast(state, earth, MODIFIERS).score).toBe(70);
  });

  it("Lightning's chance effect is left out of a preview", () => {
    const state = makeState({ seed: 99 });
    const preview = previewCast(state, lightning, MODIFIERS);

    expect(preview.chancePending).toBe(true);
    expect(state.seed).toBe(99);
  });
});

describe("resolveCast: boss rules", () => {
  it("armor takes damage after slots and element, and Armorbreaker reduces it", () => {
    const state = makeState({
      rule: { kind: "armor", value: 20 },
      numbers: numberCards([5, 5, 5, 5, 5]),
      modifiers: modifierHand([
        "armorbreaker",
        "steady",
        "steady",
        "steady",
        "steady",
      ]),
    });
    const result = resolveCast(state, null, MODIFIERS);

    // 5 + 4×9 = 41, armor 20 minus 5 ignored takes 15
    expect(result.score).toBe(26);
    expect(result.trace.at(-1)?.description).toBe("armor takes 15");
  });

  it("half first cast halves only cast 1", () => {
    const first = makeState({ ...referenceCast1(), rule: { kind: "halfFirstCast" } });
    const second = makeState({
      ...referenceCast1(),
      castNumber: 2,
      rule: { kind: "halfFirstCast" },
    });

    expect(resolveCast(first, fire, MODIFIERS).score).toBe(46);
    expect(resolveCast(second, fire, MODIFIERS).score).toBe(92);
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

  it("fires firstCast only on cast 1", () => {
    const state = makeState({
      modifiers: modifierHand([
        "first_blood",
        "first_blood",
        "first_blood",
        "first_blood",
        "first_blood",
      ]),
    });

    // 1+2+3+4+5 = 15, +8 per slot = 55 on cast 1; 15 afterwards
    expect(resolveCast(state, null, MODIFIERS).score).toBe(55);
    expect(resolveCast({ ...state, castNumber: 2 }, null, MODIFIERS).score).toBe(15);
  });

  it("fires everyNthCast on the matching cast", () => {
    const state = makeState({
      castNumber: 2,
      modifiers: modifierHand(["pulse", "pulse", "pulse", "pulse", "pulse"]),
    });

    expect(resolveCast(state, null, MODIFIERS).score).toBe(65);
  });

  it("Reforge raises the paired number before conditions", () => {
    const state = makeState({
      numbers: numberCards([4, 4, 4, 4, 4]),
      modifiers: modifierHand(["reforge", "reforge", "reforge", "reforge", "reforge"]),
    });

    expect(resolveCast(state, null, MODIFIERS).score).toBe(25);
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

    expect(preview.total).toBe(92);
    expect(preview.slotTotal).toBe(67);
    expect(preview.elementBonus).toBe(25);
    expect(preview.ruleAdjustment).toBe(0);
  });

  it("gives the element no bonus when a boss rule silences it", () => {
    const state = makeState({ ...referenceCast1(), rule: { kind: "silenceElement" } });
    const preview = previewCast(state, fire, MODIFIERS);

    expect(preview.slotTotal).toBe(67);
    expect(preview.elementBonus).toBe(0);
    expect(preview.total).toBe(67);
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

    // 67 + 25 = 92, then armor takes 20 and halving takes 46
    expect(armor.elementBonus).toBe(25);
    expect(armor.ruleAdjustment).toBe(-20);
    expect(armor.total).toBe(72);
    expect(half.ruleAdjustment).toBe(-46);
    expect(half.total).toBe(46);
  });

  it("adds up: slot total, element bonus and rule adjustment make the total", () => {
    const state = makeState({ ...referenceCast1(), rule: { kind: "armor", value: 20 } });
    const preview = previewCast(state, earth, MODIFIERS);

    expect(preview.slotTotal + preview.elementBonus + preview.ruleAdjustment).toBe(preview.total);
  });
});
