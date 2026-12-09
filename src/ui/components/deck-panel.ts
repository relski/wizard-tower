import type { Game } from "../../state/game";
import { escapeHtml } from "../html";
import { elementIcon } from "../icons";
import { toRoman } from "../roman";
import { modifierRow, numberFace } from "./card-faces";

// the owned number cards as [value, copies], from the lowest value up
function numberCounts(game: Game): [number, number][] {
  const counts = new Map<number, number>();

  for (const card of game.numberDeck) {
    counts.set(card.value, (counts.get(card.value) ?? 0) + 1);
  }

  return [...counts.entries()].sort(([a], [b]) => a - b);
}

// One number card for each value in the deck, with the number of copies under it.
function numberCards(game: Game): string {
  return numberCounts(game)
    .map(
      ([value, count]) => `
        <li class="deck-number" aria-label="${toRoman(value)}, ${count} ${count === 1 ? "card" : "cards"}">
          <div class="number-card" aria-hidden="true">${numberFace(value)}
          </div>
          <span class="deck-badge">×${count}</span>
        </li>`,
    )
    .join("");
}

// One row for each owned modifier instance. Levels belong to single copies, so two copies of one
// definition are two rows.
function modifierRows(game: Game): string {
  return game.modifierDeck.map((instance) => modifierRow(instance.cardId, instance.level)).join("");
}

// The Decks tab: the chosen element, then both owned decks as cards. The number deck has one card
// per value with its number of copies; the modifier deck has one row per owned instance, with its
// level and current effect.
export function deckPanel(game: Game): string {
  const element = game.element;

  const elementCard =
    element === null
      ? ""
      : `
      <div class="element-card" data-element="${escapeHtml(element.id)}">
        <span class="slot-name">${elementIcon(element.id)}${escapeHtml(element.name)}</span>
        <span class="slot-text">${escapeHtml(element.description)}</span>
      </div>`;

  return `
    <section class="panel deck-panel">
      <h2>Your decks</h2>
      ${elementCard}
      <div class="deck-group">
        <h3>Number deck · ${game.numberDeck.length} cards</h3>
        <ul class="deck-numbers">${numberCards(game)}</ul>
      </div>
      <div class="deck-group">
        <h3>Modifier deck · ${game.modifierDeck.length} cards</h3>
        <ul class="deck-modifiers">${modifierRows(game)}</ul>
      </div>
    </section>`;
}
