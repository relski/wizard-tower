import { describe, expect, it } from "vitest";
import {
  addModifierInstance,
  addNumberCard,
  createShopOffers,
  describeOffer,
  removeLowestNumberCard,
  removeModifier,
  stageClearGold,
  upgradeModifier,
} from "../../core/run";
import { numberCards, modifierHand } from "./test-helpers";
import { createStartingModifierDeck } from "../../data/modifier-deck";
import { createStartingNumberDeck } from "../../data/number-deck";
import { MODIFIERS } from "../../data/cards/modifiers";
import {
  ADD_NUMBER_PRICE,
  MIN_DECK_SIZE,
  MODIFIER_PRICE,
  REMOVE_LOWEST_PRICE,
  REMOVE_MODIFIER_PRICE,
  STAGE_CLEAR_GOLD,
  UNUSED_CAST_GOLD,
  UPGRADE_PRICES,
} from "../../data/tuning";

describe("stageClearGold", () => {
  it("pays a flat amount plus a bonus for each cast left over", () => {
    expect(stageClearGold(0)).toBe(STAGE_CLEAR_GOLD);
    expect(stageClearGold(2)).toBe(STAGE_CLEAR_GOLD + 2 * UNUSED_CAST_GOLD);
    expect(stageClearGold(-3)).toBe(STAGE_CLEAR_GOLD);
  });
});

describe("number deck changes", () => {
  it("adds a number card without changing the old deck", () => {
    const deck = createStartingNumberDeck();
    const next = addNumberCard(deck, 9);

    expect(next).toHaveLength(15);
    expect(next.at(-1)).toEqual({ kind: "number", value: 9 });
    expect(deck).toHaveLength(14);
  });

  it("removes one copy of the lowest number", () => {
    expect(removeLowestNumberCard(numberCards([3, 1, 1, 2, 4, 5]))).toEqual(
      numberCards([3, 1, 2, 4, 5]),
    );
  });

  it("never removes a card below the five-card minimum", () => {
    expect(() => removeLowestNumberCard(numberCards([1, 2, 3, 4, 5]))).toThrow();
  });
});

describe("modifier deck changes", () => {
  it("adds a new level-1 instance", () => {
    const deck = createStartingModifierDeck();
    const next = addModifierInstance(deck, "reforge", "m11");

    expect(next).toHaveLength(11);
    expect(next.at(-1)).toEqual({ instanceId: "m11", cardId: "reforge", level: 1 });
  });

  it("upgrades only the named instance", () => {
    const deck = createStartingModifierDeck();
    const target = deck[0]!;
    const next = upgradeModifier(deck, target.instanceId);

    expect(next[0]?.level).toBe(2);
    expect(next[1]?.level).toBe(1);
    expect(deck[0]?.level).toBe(1);
  });

  it("does not upgrade past level 3", () => {
    const deck = modifierHand(["amplify"], [3]);

    expect(() => upgradeModifier(deck, "i0")).toThrow();
  });

  it("removes the named instance while above the minimum", () => {
    const deck = createStartingModifierDeck();
    const target = deck[0]!;

    const next = removeModifier(deck, target.instanceId);

    expect(next).toHaveLength(9);
    expect(next.some((instance) => instance.instanceId === target.instanceId)).toBe(false);
  });

  it("never removes a card below the five-card minimum", () => {
    expect(() => removeModifier(createStartingModifierDeck().slice(0, MIN_DECK_SIZE), "m1")).toThrow();
  });
});

describe("createShopOffers", () => {
  const numbers = createStartingNumberDeck();
  const modifiers = createStartingModifierDeck();

  it("offers a modifier, a number card, an upgrade, a removal and a number removal", () => {
    const { offers } = createShopOffers(numbers, modifiers, MODIFIERS, 123);

    expect(offers).toHaveLength(5);
    expect(offers[0]).toMatchObject({ kind: "addModifier", price: MODIFIER_PRICE });
    expect(offers[1]).toMatchObject({ kind: "addNumber", price: ADD_NUMBER_PRICE });
    expect(offers[2]?.kind).toBe("upgradeModifier");
    expect(offers[2]?.price).toBe(UPGRADE_PRICES[0]);
    expect(offers[3]).toMatchObject({ kind: "removeModifier", price: REMOVE_MODIFIER_PRICE });
    expect(offers[4]).toEqual({ kind: "removeLowestNumber", price: REMOVE_LOWEST_PRICE });
  });

  it("prefers a modifier definition the deck does not own", () => {
    const owned = new Set(modifiers.map((instance) => instance.cardId));

    for (let seed = 1; seed <= 50; seed++) {
      const offer = createShopOffers(numbers, modifiers, MODIFIERS, seed).offers[0];

      expect(offer?.kind).toBe("addModifier");
      expect(owned.has(offer?.kind === "addModifier" ? offer.cardId : "")).toBe(false);
    }
  });

  it("offers a level-2 upgrade at the second price", () => {
    const deck = modifierHand(["amplify", "pierce", "steady", "reforge", "pulse"], [2, 2, 2, 2, 2]);
    const offer = createShopOffers(numbers, deck, MODIFIERS, 3).offers.find(
      (candidate) => candidate.kind === "upgradeModifier",
    );

    expect(offer?.price).toBe(UPGRADE_PRICES[1]);
  });

  it("leaves out removals when either deck is at the minimum", () => {
    const smallModifiers = modifiers.slice(0, MIN_DECK_SIZE);
    const smallNumbers = numbers.slice(0, MIN_DECK_SIZE);
    const { offers } = createShopOffers(smallNumbers, smallModifiers, MODIFIERS, 9);

    expect(offers.some((offer) => offer.kind === "removeModifier")).toBe(false);
    expect(offers.some((offer) => offer.kind === "removeLowestNumber")).toBe(false);
  });

  it("is repeatable for the same seed and returns the next seed", () => {
    const a = createShopOffers(numbers, modifiers, MODIFIERS, 9);
    const b = createShopOffers(numbers, modifiers, MODIFIERS, 9);

    expect(a).toEqual(b);
    expect(a.seed).not.toBe(9);
  });
});

describe("describeOffer", () => {
  it("describes every kind", () => {
    expect(describeOffer({ kind: "addModifier", cardId: "pierce", price: 20 })).toContain("modifier");
    expect(describeOffer({ kind: "upgradeModifier", instanceId: "m1", price: 25 })).toContain("Upgrade");
    expect(describeOffer({ kind: "removeModifier", instanceId: "m1", price: 10 })).toContain("Remove");
    expect(describeOffer({ kind: "addNumber", value: 8, price: 20 })).toBe(
      "Add an 8 card to your number deck",
    );
    expect(describeOffer({ kind: "removeLowestNumber", price: 15 })).toContain("lowest number");
  });
});
