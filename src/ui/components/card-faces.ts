import type { ModifierLevel } from "../../core/types";
import { MODIFIERS_BY_ID, describeModifier } from "../../data/cards/modifiers";
import { escapeHtml } from "../html";
import { icon, modifierIcon } from "../icons";
import { toRoman } from "../roman";

// The face of a number card: a Roman numeral in an arch between two decorated strips. It is the
// inside of a `.number-card`, shared by the cast hand and the Decks tab.
export function numberFace(value: number): string {
  return `
        <span class="number-card-inner">
          <span class="number-card-top">${icon("sparkle")}</span>
          <span class="number-card-arch"><span class="number-card-value">${toRoman(value)}</span></span>
          <span class="number-card-bottom">${icon("moon")}</span>
        </span>`;
}

// One modifier as a row of a list (`ul.deck-modifiers`): a card on the left (level, icon, sparkle,
// like the cards in the cast hand) and its name and what it does at this level on the right.
// `count` is the number of identical copies the row stands for. Shared by the Decks tab and the
// starting decks popup.
export function modifierRow(cardId: string, level: ModifierLevel, count = 1): string {
  const definition = MODIFIERS_BY_ID.get(cardId);
  const name = definition?.name ?? cardId;
  const effect = definition === undefined ? "" : describeModifier(definition, level);
  const copies = count === 1 ? "" : ` ×${count}`;

  return `
        <li class="deck-modifier">
          <span class="deck-modifier-card" aria-hidden="true">
            <span class="modifier-card-level">Lv ${level}</span>
            <span class="deck-modifier-art"><span class="modifier-card-icon">${modifierIcon(definition)}</span></span>
            <span class="modifier-card-foot">${icon("sparkle")}</span>
          </span>
          <span class="deck-modifier-info">
            <span class="deck-modifier-name">${escapeHtml(name)}${copies}<span class="sr-only"> level ${level}</span></span>
            <span class="deck-modifier-text">${escapeHtml(effect)}</span>
          </span>
        </li>`;
}
