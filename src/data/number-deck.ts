import type { NumberCard } from "../core/types";

// The starting number deck: two copies of every value from 1 to 7, fourteen cards in all.
// A cast draws five, so the deck allows two full casts before its first reshuffle.
const NUMBER_VALUES = [1, 2, 3, 4, 5, 6, 7];
const COPIES_PER_VALUE = 2;

export function createStartingNumberDeck(): NumberCard[] {
  const deck: NumberCard[] = [];

  for (const value of NUMBER_VALUES) {
    for (let copy = 0; copy < COPIES_PER_VALUE; copy++) {
      deck.push({ kind: "number", value });
    }
  }

  return deck;
}
