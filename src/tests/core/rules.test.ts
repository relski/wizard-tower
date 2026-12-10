import { describe, expect, it } from "vitest";
import { describeRule } from "../../core/rules";
import { BOSS_RULES } from "../../data/stages/bosses";
import type { StageRule } from "../../core/types";

describe("describeRule", () => {
  it("describes each of the six dual-deck boss rules", () => {
    expect(describeRule({ kind: "halfValueAbove", threshold: 5 })).toBe(
      "Number cards above 5 count as half value",
    );
    expect(describeRule({ kind: "silenceElement" })).toBe("Your element's effects do not trigger");
    expect(describeRule({ kind: "armor", value: 20 })).toBe("Every cast loses 20 damage");
    expect(describeRule({ kind: "regeneration", heal: 30 })).toBe("Heals 30 HP after every cast");
    expect(describeRule({ kind: "halfFirstCast" })).toBe("The first cast deals half damage");
    expect(describeRule({ kind: "sealedSlot", slot: 0 })).toBe(
      "The modifier in slot 1 does nothing",
    );
  });

  it("has a text for every rule in the boss pool", () => {
    for (const rule of BOSS_RULES) {
      expect(describeRule(rule).length).toBeGreaterThan(0);
    }
  });

  it("uses the correct ordinal in the Unstable Magic text", () => {
    const text = (bonusEvery: number) =>
      describeRule({
        kind: "unstableMagic",
        bonusEvery,
        bonusMultiplier: 2,
        penaltyMultiplier: 0.75,
      });

    expect(text(1)).toContain("Every 1st cast");
    expect(text(2)).toContain("Every 2nd cast");
    expect(text(3)).toContain("Every 3rd cast");
    expect(text(4)).toContain("Every 4th cast");
    expect(text(11)).toContain("Every 11th cast");
    expect(text(21)).toContain("Every 21st cast");
    expect(text(23)).toContain("Every 23rd cast");
  });

  it("keeps all twenty boss rules", () => {
    expect(BOSS_RULES).toHaveLength(20);

    const kinds = new Set<StageRule["kind"]>(BOSS_RULES.map((rule) => rule.kind));

    expect(kinds).toEqual(
      new Set([
        "halfValueAbove",
        "silenceElement",
        "armor",
        "regeneration",
        "halfFirstCast",
        "sealedSlot",
        "reflection",
        "fortified",
        "disruption",
        "enrage",
        "evenHalved",
        "shadowVeil",
        "ancientWard",
        "chaos",
        "lastStand",
        "bloodPact",
        "arcaneBarrier",
        "unstableMagic",
        "punishment",
        "ironWill",
      ]),
    );
  });
});
