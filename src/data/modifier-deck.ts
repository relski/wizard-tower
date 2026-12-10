import type { ModifierInstance } from "../core/types";
import { shuffle } from "../core/rng";
import { MODIFIERS } from "./cards/modifiers";

// The starting modifier deck: ten distinct level-1 definitions drawn from the whole pool. The run's
// seed chooses them, so the same seed always gives the same deck and a Re-roll gives a new one.
// Instance ids are stable and only need to be unique inside a run; new shop purchases continue the
// same numbering with Game.nextInstanceNumber.
const STARTER_DECK_SIZE = 10;

export function createStartingModifierDeck(seed: number): ModifierInstance[] {
  const rolled = shuffle(MODIFIERS, seed);

  return rolled.cards.slice(0, STARTER_DECK_SIZE).map((card, index) => ({
    instanceId: `m${index + 1}`,
    cardId: card.id,
    level: 1 as const,
  }));
}

// the next instance number a run should use for a shop purchase
export function nextInstanceNumberFor(deck: readonly ModifierInstance[]): number {
  const highest = deck.reduce((max, instance) => {
    const match = /^m(\d+)$/.exec(instance.instanceId);
    const number = match === null ? 0 : Number(match[1]);

    return Math.max(max, number);
  }, 0);

  return highest + 1;
}
