import { describe, expect, it } from "vitest";
import { toRoman } from "../../ui/roman";

describe("toRoman", () => {
  it("writes the card values 1 to 9", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(toRoman)).toEqual([
      "I",
      "II",
      "III",
      "IV",
      "V",
      "VI",
      "VII",
      "VIII",
      "IX",
    ]);
  });

  it("writes larger values", () => {
    expect(toRoman(10)).toBe("X");
    expect(toRoman(14)).toBe("XIV");
    expect(toRoman(39)).toBe("XXXIX");
  });

  it("falls back to digits outside the range it can write", () => {
    expect(toRoman(0)).toBe("0");
    expect(toRoman(-3)).toBe("-3");
    expect(toRoman(40)).toBe("40");
    expect(toRoman(2.5)).toBe("2.5");
  });
});
