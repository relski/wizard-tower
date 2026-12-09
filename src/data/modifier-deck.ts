import type { ModifierInstance } from "../core/types";
import { STARTER_MODIFIER_IDS } from "./cards/modifiers";

// The starting modifier deck: two level-1 instances of each starter definition, ten in all.
// Instance ids are stable and only need to be unique inside a run; new shop purchases continue
// the same numbering with Game.nextInstanceNumber.
const COPIES_PER_DEFINITION = 2;

export function createStartingModifierDeck(): ModifierInstance[] {
  const deck: ModifierInstance[] = [];
  let instanceNumber = 1;

  for (const cardId of STARTER_MODIFIER_IDS) {
    for (let copy = 0; copy < COPIES_PER_DEFINITION; copy++) {
      deck.push({ instanceId: `m${instanceNumber}`, cardId, level: 1 });
      instanceNumber += 1;
    }
  }

  return deck;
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
