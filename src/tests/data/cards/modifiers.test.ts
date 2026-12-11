import { describe, expect, it } from "vitest";
import {
  MODIFIERS,
  MODIFIERS_BY_ID,
  describeModifier,
} from "../../../data/cards/modifiers";

describe("modifier definitions", () => {
  it("has 42 unique definitions", () => {
    expect(MODIFIERS).toHaveLength(42);
    expect(new Set(MODIFIERS.map((card) => card.id)).size).toBe(42);
    expect(MODIFIERS_BY_ID.size).toBe(42);
  });

  it("gives every definition at least one effect with three level values", () => {
    for (const card of MODIFIERS) {
      expect(card.type).toBe("modifier");
      expect(card.effects.length).toBeGreaterThan(0);

      for (const effect of card.effects) {
        expect(effect.action.values).toHaveLength(3);
        expect(effect.text).toContain("{v}");
      }
    }
  });

  it("never lowers a modifier's value as its level rises", () => {
    for (const card of MODIFIERS) {
      for (const effect of card.effects) {
        const [one, two, three] = effect.action.values;

        expect(two).toBeGreaterThanOrEqual(one);
        expect(three).toBeGreaterThanOrEqual(two);
      }
    }
  });

  it("describes a card at the requested level", () => {
    const highRoller = MODIFIERS_BY_ID.get("high_roller");

    expect(highRoller).not.toBeUndefined();
    expect(describeModifier(highRoller!, 1)).toBe("+10 if the number is 6 or higher");
    expect(describeModifier(highRoller!, 3)).toBe("+22 if the number is 6 or higher");
  });

  it("shows a chance modifier's percent and multiplier", () => {
    const critical = MODIFIERS_BY_ID.get("critical");
    const jackpot = MODIFIERS_BY_ID.get("jackpot");

    expect(critical).not.toBeUndefined();
    expect(describeModifier(critical!, 1)).toBe("35% chance of ×4 slot damage");
    expect(describeModifier(critical!, 3)).toBe("45% chance of ×5 slot damage");
    expect(describeModifier(jackpot!, 1)).toBe("15% chance of ×8 slot damage");
    expect(describeModifier(jackpot!, 3)).toBe("25% chance of ×10 slot damage");
  });

  it("describes the per-count, stage and number-rewriting modifiers", () => {
    expect(describeModifier(MODIFIERS_BY_ID.get("spread")!, 2)).toBe(
      "+3 per point between the hand's highest and lowest number",
    );
    expect(describeModifier(MODIFIERS_BY_ID.get("hoard")!, 1)).toBe("+2 per 10 gold held");
    expect(describeModifier(MODIFIERS_BY_ID.get("finisher")!, 1)).toBe(
      "+21 if the enemy has less than half its HP left",
    );
    expect(describeModifier(MODIFIERS_BY_ID.get("mimic")!, 3)).toBe(
      "Counts as the hand's highest number, +6",
    );
  });

  it("only ever changes the damage of its own slot", () => {
    const actions = new Set(
      MODIFIERS.flatMap((card) => card.effects.map((effect) => effect.action.kind)),
    );

    expect(actions).toEqual(new Set(["addDamage", "mulDamage", "addDamagePer", "mimicHighest"]));
  });
});
