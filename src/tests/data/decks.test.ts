import { describe, expect, it } from "vitest";
import { createStartingModifierDeck, nextInstanceNumberFor } from "../../data/modifier-deck";
import { createStartingNumberDeck } from "../../data/number-deck";
import { MODIFIERS } from "../../data/cards/modifiers";

describe("starting number deck", () => {
  it("has two copies of every value from 1 to 7", () => {
    const deck = createStartingNumberDeck();

    expect(deck).toHaveLength(14);

    for (let value = 1; value <= 7; value++) {
      expect(deck.filter((card) => card.value === value)).toHaveLength(2);
    }
  });
});

describe("starting modifier deck", () => {
  it("rolls ten distinct level-1 definitions from the pool", () => {
    const deck = createStartingModifierDeck(1);

    expect(deck).toHaveLength(10);
    expect(new Set(deck.map((instance) => instance.cardId)).size).toBe(10);

    for (const instance of deck) {
      expect(instance.level).toBe(1);
      expect(MODIFIERS.some((card) => card.id === instance.cardId)).toBe(true);
    }
  });

  it("gives every instance a unique id", () => {
    const deck = createStartingModifierDeck(1);

    expect(new Set(deck.map((instance) => instance.instanceId)).size).toBe(10);
  });

  it("is repeatable for the same seed and changes with another", () => {
    expect(createStartingModifierDeck(7)).toEqual(createStartingModifierDeck(7));
    expect(createStartingModifierDeck(7)).not.toEqual(createStartingModifierDeck(8));
  });

  it("points a new purchase at the next free instance number", () => {
    expect(nextInstanceNumberFor(createStartingModifierDeck(1))).toBe(11);
  });
});
