import { describe, expect, it } from "vitest";
import { dealCast } from "../../core/deck";
import { CAST_SIZE, MIN_DECK_SIZE } from "../../data/tuning";

const cards = (values: readonly number[]): number[] => [...values];

describe("dealCast", () => {
  it("deals five cards and leaves the rest in the draw pile", () => {
    const result = dealCast(cards([1, 2, 3, 4, 5, 6, 7]), [], 1);

    expect(result.hand).toEqual([1, 2, 3, 4, 5]);
    expect(result.drawPile).toEqual([6, 7]);
    expect(result.discardPile).toEqual([]);
    expect(result.seed).toBe(1);
  });

  it("reshuffles only its own discard pile when the draw pile is short", () => {
    const result = dealCast(cards([1, 2]), cards([3, 4, 5, 6, 7]), 9);

    expect(result.hand).toHaveLength(CAST_SIZE);
    expect([...result.hand, ...result.drawPile].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(result.drawPile).toHaveLength(2);
    expect(result.discardPile).toEqual([]);
    expect(result.seed).not.toBe(9);
  });

  it("is repeatable for the same seed", () => {
    const a = dealCast(cards([1, 2]), cards([3, 4, 5, 6, 7]), 42);
    const b = dealCast(cards([1, 2]), cards([3, 4, 5, 6, 7]), 42);

    expect(a).toEqual(b);
  });

  it("refuses to deal a deck below the five-card minimum", () => {
    expect(() => dealCast(cards([1, 2, 3, 4]), [], 1)).toThrow();
    expect(MIN_DECK_SIZE).toBe(CAST_SIZE);
  });

  it("does not mutate the piles it is given", () => {
    const draw = cards([1, 2, 3]);
    const discard = cards([4, 5, 6, 7]);

    dealCast(draw, discard, 3);

    expect(draw).toEqual([1, 2, 3]);
    expect(discard).toEqual([4, 5, 6, 7]);
  });
});
