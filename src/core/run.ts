import {
  ADD_NUMBER_PRICE,
  MIN_DECK_SIZE,
  MODIFIER_LEVELS,
  MODIFIER_PRICE,
  NUMBER_CARD_VALUES,
  REMOVE_LOWEST_PRICE,
  REMOVE_MODIFIER_PRICE,
  STAGE_CLEAR_GOLD,
  UNUSED_CAST_GOLD,
  UPGRADE_PRICES,
} from "../data/tuning";
import { pickRandom } from "./rng";
import type {
  ModifierDefinition,
  ModifierInstance,
  ModifierLevel,
  NumberCard,
} from "./types";

// What the player can buy in the shop. Every offer is bought once and then leaves the shop.
export type ShopOffer =
  | { kind: "addModifier", cardId: string, price: number }
  | { kind: "upgradeModifier", instanceId: string, price: number }
  | { kind: "removeModifier", instanceId: string, price: number }
  | { kind: "addNumber", value: number, price: number }
  | { kind: "removeLowestNumber", price: number };

// gold for clearing a stage: a flat amount plus a bonus for every cast left over
export function stageClearGold(castsRemaining: number): number {
  return STAGE_CLEAR_GOLD + UNUSED_CAST_GOLD * Math.max(0, castsRemaining);
}

export function describeOffer(offer: ShopOffer): string {
  switch (offer.kind) {
    case "addModifier":
      return "Add a new modifier to your modifier deck";
    case "upgradeModifier":
      return "Upgrade an owned modifier to its next level";
    case "removeModifier":
      return "Remove an owned modifier from your modifier deck";
    case "addNumber":
      // "an 8", "a 9"; the offered values are 6 to 9
      return `Add ${offer.value === 8 ? "an" : "a"} ${offer.value} card to your number deck`;
    case "removeLowestNumber":
      return "Remove your lowest number card from your number deck";
  }
}

// Number deck changes: each returns a new deck and leaves the old one alone.

export function addNumberCard(deck: readonly NumberCard[], value: number): NumberCard[] {
  return [...deck, { kind: "number", value }];
}

export function removeLowestNumberCard(deck: readonly NumberCard[]): NumberCard[] {
  if (deck.length <= MIN_DECK_SIZE) {
    throw new Error(`The number deck must keep at least ${MIN_DECK_SIZE} cards`);
  }

  let lowestIndex = 0;

  deck.forEach((card, index) => {
    if (card.value < (deck[lowestIndex]?.value ?? Infinity)) {
      lowestIndex = index;
    }
  });

  return deck.filter((_, index) => index !== lowestIndex);
}

// Modifier deck changes. Two copies of a definition are separate instances and upgrade alone.

export function addModifierInstance(
  deck: readonly ModifierInstance[],
  cardId: string,
  instanceId: string,
): ModifierInstance[] {
  return [...deck, { instanceId, cardId, level: 1 }];
}

export function upgradeModifier(
  deck: readonly ModifierInstance[],
  instanceId: string,
): ModifierInstance[] {
  const instance = deck.find((candidate) => candidate.instanceId === instanceId);

  if (instance === undefined) {
    throw new Error(`There is no modifier instance "${instanceId}"`);
  }

  if (instance.level >= MODIFIER_LEVELS) {
    throw new Error(`Modifier instance "${instanceId}" is already at the maximum level`);
  }

  return deck.map((candidate) =>
    candidate.instanceId === instanceId
      ? { ...candidate, level: (candidate.level + 1) as ModifierLevel }
      : candidate,
  );
}

export function removeModifier(
  deck: readonly ModifierInstance[],
  instanceId: string,
): ModifierInstance[] {
  if (deck.length <= MIN_DECK_SIZE) {
    throw new Error(`The modifier deck must keep at least ${MIN_DECK_SIZE} cards`);
  }

  if (!deck.some((candidate) => candidate.instanceId === instanceId)) {
    throw new Error(`There is no modifier instance "${instanceId}"`);
  }

  return deck.filter((candidate) => candidate.instanceId !== instanceId);
}

function modifierUpgradePrice(level: ModifierLevel): number | null {
  return UPGRADE_PRICES[level - 1] ?? null;
}

// Shop offers: a new modifier, a number-card change, an owned modifier's next level, and a
// modifier removal while the deck stays above the minimum. The random picks use the seeded RNG.
export function createShopOffers(
  numberDeck: readonly NumberCard[],
  modifierDeck: readonly ModifierInstance[],
  definitions: readonly ModifierDefinition[],
  seed: number,
): { offers: ShopOffer[], seed: number } {
  const owned = new Set(modifierDeck.map((instance) => instance.cardId));
  const fresh = definitions.filter((definition) => !owned.has(definition.id));
  const modifierPool = fresh.length > 0 ? fresh : definitions;
  const modifier = pickRandom(modifierPool, seed);
  const number = pickRandom(NUMBER_CARD_VALUES, modifier.seed);
  const offers: ShopOffer[] = [
    { kind: "addModifier", cardId: modifier.value.id, price: MODIFIER_PRICE },
    { kind: "addNumber", value: number.value, price: ADD_NUMBER_PRICE },
  ];
  let nextSeed = number.seed;

  const upgradeable = modifierDeck.filter((instance) => instance.level < MODIFIER_LEVELS);

  if (upgradeable.length > 0) {
    const upgrade = pickRandom(upgradeable, nextSeed);
    const price = modifierUpgradePrice(upgrade.value.level);

    nextSeed = upgrade.seed;

    if (price !== null) {
      offers.push({ kind: "upgradeModifier", instanceId: upgrade.value.instanceId, price });
    }
  }

  if (modifierDeck.length > MIN_DECK_SIZE) {
    const removal = pickRandom(modifierDeck, nextSeed);

    nextSeed = removal.seed;
    offers.push({ kind: "removeModifier", instanceId: removal.value.instanceId, price: REMOVE_MODIFIER_PRICE });
  }

  if (numberDeck.length > MIN_DECK_SIZE) {
    offers.push({ kind: "removeLowestNumber", price: REMOVE_LOWEST_PRICE });
  }

  return { offers, seed: nextSeed };
}
