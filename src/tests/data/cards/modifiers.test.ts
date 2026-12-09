import { describe, expect, it } from "vitest";
import {
  MODIFIERS,
  MODIFIERS_BY_ID,
  STARTER_MODIFIER_IDS,
  describeModifier,
} from "../../../data/cards/modifiers";

describe("modifier definitions", () => {
  it("has 34 unique definitions", () => {
    expect(MODIFIERS).toHaveLength(34);
    expect(new Set(MODIFIERS.map((card) => card.id)).size).toBe(34);
    expect(MODIFIERS_BY_ID.size).toBe(34);
  });

  it("gives every definition one effect with three level values", () => {
    for (const card of MODIFIERS) {
      expect(card.type).toBe("modifier");
      expect(card.effects.length).toBeGreaterThan(0);

      for (const effect of card.effects) {
        expect(effect.action.values).toHaveLength(3);
        expect(effect.text).toContain("{v}");
      }
    }
  });

  it("has a definition for each starter id", () => {
    for (const id of STARTER_MODIFIER_IDS) {
      expect(MODIFIERS_BY_ID.has(id)).toBe(true);
    }
  });

  it("describes a card at the requested level", () => {
    const highRoller = MODIFIERS_BY_ID.get("high_roller");

    expect(highRoller).not.toBeUndefined();
    expect(describeModifier(highRoller!, 1)).toBe("+10 if the number is 6 or 7");
    expect(describeModifier(highRoller!, 3)).toBe("+22 if the number is 6 or 7");
  });

  it("shows a chance modifier's percent and multiplier", () => {
    const critical = MODIFIERS_BY_ID.get("critical");

    expect(critical).not.toBeUndefined();
    expect(describeModifier(critical!, 1)).toBe("20% chance of ×2 slot damage");
    expect(describeModifier(critical!, 3)).toBe("30% chance of ×2 slot damage");
  });
});
