import { CAST_SIZE, MIN_DECK_SIZE } from "../data/tuning";
import { shuffle } from "./rng";

export type Dealt<T> = {
  hand: T[];
  drawPile: T[];
  discardPile: T[];
  seed: number;
};

// Deals one full cast from a deck with independent draw and discard piles. When the draw pile is
// short, only that deck's own discard pile is shuffled back in. The other deck is untouched.
export function dealCast<T>(
  drawPile: readonly T[],
  discardPile: readonly T[],
  seed: number,
): Dealt<T> {
  let pile = [...drawPile];
  let discard = [...discardPile];
  let currentSeed = seed;

  if (pile.length < CAST_SIZE) {
    const combined = [...pile, ...discardPile];

    if (combined.length < MIN_DECK_SIZE) {
      throw new Error(`Cannot deal a cast: the deck has only ${combined.length} cards`);
    }

    const reshuffled = shuffle(combined, currentSeed);

    pile = reshuffled.cards;
    discard = [];
    currentSeed = reshuffled.seed;
  }

  return {
    hand: pile.slice(0, CAST_SIZE),
    drawPile: pile.slice(CAST_SIZE),
    discardPile: discard,
    seed: currentSeed,
  };
}
