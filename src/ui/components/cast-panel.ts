import type { CastPreview, ElementDefinition, StageState } from "../../core/types";
import { MODIFIERS_BY_ID, describeModifier } from "../../data/cards/modifiers";
import type { Game } from "../../state/game";
import { previewOf } from "../../state/game";
import { escapeHtml } from "../html";
import { icon, modifierIcon } from "../icons";
import { numberFace } from "./card-faces";
import type { CastView } from "../ui-state";

type CastPanelOptions = {
  locked?: boolean,
  selectedModifier?: number | null,
  // the cast animation, while it plays: the columns glow left to right as the damage is added up
  cast?: CastView | null,
  // a hand was just dealt: the cards animate into place, the numbers first, then the modifiers
  deal?: boolean,
  // the buttons (Finalize Cast) that sit at the bottom of the projected cast card
  actions?: string,
};

// The casts left in the stage as a row of filled circles, one per cast.
function castMeter(castsRemaining: number): string {
  const pips = Array.from(
    { length: Math.max(0, castsRemaining) },
    () => `<span class="cast-pip"></span>`,
  ).join("");
  const label = `${castsRemaining} ${castsRemaining === 1 ? "cast" : "casts"} left`;

  return `<span class="cast-meter"><span aria-hidden="true">Casts</span><span class="cast-pips" role="img" aria-label="${label}">${pips}</span></span>`;
}

// The class and style that put a card in the deal animation: the style's index is the card's
// place in the order of the deal (the delay is worked out from it in the stylesheet).
function dealAttributes(dealIndex: number | null): { className: string, style: string } {
  return dealIndex === null
    ? { className: "", style: "" }
    : { className: " deal", style: ` style="--deal-index: ${dealIndex}"` };
}

// One of the five fixed number cards: a Roman numeral in an arch between two decorated strips.
// It is not a button, because the numbers never move.
function numberCard(stage: StageState, slot: number, dealIndex: number | null): string {
  const value = stage.numbers[slot]?.value ?? 0;
  const deal = dealAttributes(dealIndex);

  return `
      <div class="number-card${deal.className}"${deal.style} role="img" aria-label="Slot ${slot + 1}, number ${value}">${numberFace(value)}
      </div>`;
}

// The modifier under a number card, with its level, icon and name. A card whose condition does
// not fire is greyed out. With no modifier selected a tap selects the card; with one selected a
// tap on another card swaps the two (the slot tap of the store). The slot's damage is on the link
// above the card, and in its label for screen readers.
function modifierCard(
  stage: StageState,
  preview: CastPreview | null,
  slot: number,
  selected: number | null,
  canTap: boolean,
  dealIndex: number | null,
): string {
  const modifierIndex = stage.assignments[slot];
  const instance = modifierIndex === undefined ? undefined : stage.modifiers[modifierIndex];

  if (modifierIndex === undefined || instance === undefined) {
    return `<div class="modifier-card is-empty" aria-hidden="true"></div>`;
  }

  const definition = MODIFIERS_BY_ID.get(instance.cardId);
  const name = definition?.name ?? instance.cardId;
  const result = preview?.slots[slot];
  const isSelected = selected === modifierIndex;
  const swaps = selected !== null && !isSelected;

  const stateClass =
    result === undefined ? "" : result.sealed ? " is-sealed" : result.active ? "" : " is-inactive";
  const stateText =
    result === undefined ? "" : result.sealed ? ", sealed" : result.active ? "" : ", not active";
  const damageText = result === undefined ? "" : `, ${result.damage} damage`;
  const action = swaps
    ? `data-action="assign-slot" data-slot="${slot}"`
    : `data-action="select-modifier" data-index="${modifierIndex}"`;
  const label = `Slot ${slot + 1}: ${name} level ${instance.level}${damageText}${stateText}`;
  const deal = dealAttributes(dealIndex);

  return `
      <button class="modifier-card${stateClass}${isSelected ? " selected" : ""}${deal.className}"${deal.style} ${action} data-modifier="${modifierIndex}"
        aria-pressed="${isSelected}" aria-label="${escapeHtml(label)}" ${canTap ? "" : "disabled"}>
        <span class="modifier-card-level">Lv ${instance.level}</span>
        <span class="modifier-card-body">
          <span class="modifier-card-icon">${modifierIcon(definition)}</span>
          <span class="modifier-card-name">${escapeHtml(name)}</span>
        </span>
        <span class="modifier-card-foot">${icon("sparkle")}</span>
      </button>`;
}

// The link between a number card and its modifier: a short line with the slot's projected damage
// on it, so the pair reads as one unit (number, then modifier, gives this damage). It takes the
// state of the modifier: greyed when its condition does not fire, warning-colored when sealed.
function slotLink(preview: CastPreview | null, slot: number, dealIndex: number | null): string {
  const result = preview?.slots[slot];
  const stateClass =
    result === undefined ? "" : result.sealed ? " is-sealed" : result.active ? "" : " is-inactive";
  const deal = dealAttributes(dealIndex);

  return `<span class="slot-link${stateClass}${deal.className}"${deal.style} aria-hidden="true"><span class="slot-link-chip">↓ ${result === undefined ? "" : result.damage}</span></span>`;
}

// The glow classes of a column while a cast plays: the columns already added up glow (`is-lit`),
// the one just added flares up (`is-lighting`, a short animation), and once the damage is totaled
// all of them fade out together (`is-fading`).
function glowClasses(slot: number, cast: CastView | null): string {
  if (cast === null || slot >= cast.lit) {
    return "";
  }

  return ` is-lit${cast.fade ? " is-fading" : ""}${cast.lighting === slot ? " is-lighting" : ""}`;
}

// One column of the hand: the number card, the link with its damage, and the modifier under it,
// in one frame. While a modifier is selected its column is lit and the numbers and links of the
// other columns are dimmed, so it is clear which number it is on and where it could go.
function slotColumn(
  stage: StageState,
  preview: CastPreview | null,
  slot: number,
  selected: number | null,
  canTap: boolean,
  deal: boolean,
  cast: CastView | null,
): string {
  const modifierIndex = stage.assignments[slot];
  const stateClass =
    (selected === null ? "" : selected === modifierIndex ? " is-selected" : " is-dimmed") +
    glowClasses(slot, cast);
  // the deal order: the number cards from the first to the last, then the modifier cards
  const numberDeal = deal ? slot : null;
  const modifierDeal = deal ? stage.numbers.length + slot : null;

  return `
      <div class="slot-column${stateClass}" data-slot="${slot}">
        ${numberCard(stage, slot, numberDeal)}
        ${slotLink(preview, slot, modifierDeal)}
        ${modifierCard(stage, preview, slot, selected, canTap, modifierDeal)}
      </div>`;
}

// What the selected modifier does, in a bubble under the hand (over the deck counts) with its
// tip pointing at the selected column. It is the way to inspect a card.
function slotEffect(stage: StageState, selected: number | null, canTap: boolean): string {
  const instance = selected === null ? undefined : stage.modifiers[selected];

  if (selected === null || instance === undefined || !canTap) {
    return "";
  }

  const slot = stage.assignments.indexOf(selected);

  if (slot === -1) {
    return "";
  }

  const definition = MODIFIERS_BY_ID.get(instance.cardId);
  const name = definition?.name ?? instance.cardId;
  const effect = definition === undefined ? "" : describeModifier(definition, instance.level);

  return `
      <div class="slot-effect" style="--column: ${slot}" role="status">
        <strong>${escapeHtml(name)} · Lv ${instance.level}</strong>
        ${escapeHtml(effect)}
      </div>`;
}

// A deck's draw and discard counts: the draw pile as a filled box and the discard pile as a
// dashed one.
function pileCounts(label: string, kind: "numbers" | "modifiers", draw: number, discard: number): string {
  return `
      <div class="deck-count deck-count-${kind}" role="group" aria-label="${label}: ${draw} to draw, ${discard} discarded">
        <span class="deck-count-name">${label}</span>
        <span class="pile"><span class="pile-box pile-draw">${draw}</span><span class="pile-label">Draw</span></span>
        <span class="pile"><span class="pile-box pile-discard">${discard}</span><span class="pile-label">Disc</span></span>
      </div>`;
}

// The projected cast: the slot total, what the element adds (and what a boss rule takes, if any),
// the projected total, and the action buttons at the bottom of the same card.
function projectedCard(
  preview: CastPreview | null,
  element: ElementDefinition | null,
  actions: string,
): string {
  if (preview === null) {
    return actions === "" ? "" : `<section class="panel projected-card">${actions}</section>`;
  }

  const parts = [String(preview.slotTotal)];

  if (element !== null) {
    parts.push(`+ ${preview.elementBonus} ${escapeHtml(element.name)}`);
  }

  if (preview.ruleAdjustment !== 0) {
    parts.push(`− ${Math.abs(preview.ruleAdjustment)} Boss rule`);
  }

  const note = preview.chancePending
    ? "Chance effects are not included; a lucky cast can score higher."
    : "Chance effects, if any, are not included.";

  return `
    <section class="panel projected-card">
      <div class="projected-row">
        <div class="projected-info">
          <div class="projected-head">
            <h2 class="projected-title">Projected cast</h2>
            <span class="projected-chip">${parts.join(" ")}</span>
          </div>
          <p class="projected-note">${note}</p>
        </div>
        <strong class="cast-projected">${preview.total}</strong>
      </div>
      ${actions}
    </section>`;
}

// The cast panel, top to bottom: the hand's title and the casts left, the five fixed number cards
// with a modifier card under each, both decks' draw and discard counts, and the projected cast
// with the Finalize Cast button. Tapping a modifier selects it; tapping another one swaps
// the two, which is the store's assignModifier.
export function castPanel(game: Game, stage: StageState, options: CastPanelOptions = {}): string {
  const selected = options.selectedModifier ?? null;
  const ready = stage.status === "ready";
  const canTap = ready && !options.locked;
  const preview = previewOf(game);
  const slotCount = stage.numbers.length;
  const deal = options.deal === true;

  const hand =
    slotCount === 0
      ? ""
      : `
      <div class="hand">
        <div class="slot-columns" role="group" aria-label="Number cards, each with the modifier assigned to it">${stage.numbers.map((_, slot) => slotColumn(stage, preview, slot, selected, canTap, deal, options.cast ?? null)).join("")}</div>
        ${slotEffect(stage, selected, canTap)}
      </div>`;

  return `
    <div class="cast-panel">
      <div class="cast-head">
        ${castMeter(stage.castsRemaining)}
      </div>
      ${hand}
      <div class="deck-counts">
        ${pileCounts("Numbers", "numbers", stage.numberDrawPile.length, stage.numberDiscardPile.length)}
        ${pileCounts("Modifiers", "modifiers", stage.modifierDrawPile.length, stage.modifierDiscardPile.length)}
      </div>
      ${projectedCard(preview, game.element, options.actions ?? "")}
    </div>`;
}
