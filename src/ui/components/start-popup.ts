import type { ModifierLevel } from "../../core/types";
import type { Game } from "../../state/game";
import { modifierRow } from "./card-faces";

// How many times the start popup lets the player re-roll the run before the first cast. The deck
// is random, so the budget keeps the start screen from being an unlimited mulligan.
export const REROLL_LIMIT = 3;

// Groups the starting modifier deck by definition and level, so identical copies (from a shop
// purchase later) read as one row ("Amplify ×2", Lv 1). The rows are the same ones the Decks tab
// shows.
function modifierRows(game: Game): string {
  const groups = new Map<string, { cardId: string, level: ModifierLevel, count: number }>();

  for (const instance of game.modifierDeck) {
    const key = `${instance.cardId}:${instance.level}`;
    const group = groups.get(key);

    if (group === undefined) {
      groups.set(key, { cardId: instance.cardId, level: instance.level, count: 1 });
    } else {
      group.count += 1;
    }
  }

  return [...groups.values()]
    .map((group) => modifierRow(group.cardId, group.level, group.count))
    .join("");
}

// The popup shown after the element is chosen: what the run starts with, the number deck and the
// modifier deck. Each cast draws five numbers and five modifiers, so the player is told both
// decks before the first cast. (The element is the one just picked, and is on the Decks tab.)
// Re-roll starts a new seed with the same element; the seed is shown so the run can be repeated,
// and the player has REROLL_LIMIT re-rolls.
export function startingDecksPopup(game: Game, rerollsLeft: number): string {
  if (game.element === null) {
    return "";
  }

  const numberValues = [...new Set(game.numberDeck.map((card) => card.value))].sort((a, b) => a - b);
  const range = numberValues.length === 0
    ? "none"
    : `${numberValues[0]}–${numberValues[numberValues.length - 1]}`;

  return `
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="start-title">
        <h2 id="start-title">Your starting decks</h2>
        <p class="muted">Every cast draws five numbers and five modifiers. Pair them, then finalize.</p>
        <div class="pending-card">
          <span class="slot-name">Number deck · ${game.numberDeck.length} cards</span>
          <span class="slot-text">Two copies of each value from ${range}.</span>
        </div>
        <div class="deck-group">
          <h3>Modifier deck · ${game.modifierDeck.length} cards</h3>
          <ul class="deck-modifiers">${modifierRows(game)}</ul>
        </div>
        <p class="muted">Seed ${game.startSeed}</p>
        <div class="modal-actions">
          <button class="action-primary" data-action="start-run">Start</button>
          <button class="action-secondary" data-action="reroll" ${rerollsLeft <= 0 ? "disabled" : ""}>Re-roll (${rerollsLeft} left)</button>
        </div>
      </div>
    </div>`;
}
