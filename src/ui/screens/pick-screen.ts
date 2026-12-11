import { ELEMENTS } from "../../data/cards/elements";
import type { Game } from "../../state/game";
import { escapeHtml } from "../html";
import { elementIcon } from "../icons";
import type { UiState } from "../ui-state";
import { screenShell } from "./screen-shell";

// The first screen of a run: the four elements in one row, each a big icon over its name.
// Tapping one selects it and shows what it does under the row (the descriptions are too long to
// fit beside the icons), and the Choose button pinned at the bottom starts the run with it.
// The first element is selected until the player taps another. The title alone is fixed; the
// explanation scrolls with the elements, so a short screen still shows them above the fold.
export function pickScreen(game: Game, ui: UiState): string {
  const selected = ELEMENTS.find((card) => card.id === ui.pickElement) ?? ELEMENTS[0];

  const top = `
      <div class="title-block">
        <h1>WIZARD TOWER</h1>
      </div>`;

  const intro = `
      <div class="game-info">
        <p>Each cast draws five number cards and five modifiers. Pair every modifier with a number, preview each slot, then finalize the cast.</p>
        <br>
        <p>The numbers keep the order they were drawn; only the modifiers move. A modifier whose condition misses keeps the number's damage, so the decision is where each card does the most.</p>
        <br>
        <p>Your element stays fixed for the entire run and applies once to the combined total.</p>
      </div>`;

  const row = ELEMENTS.map(
    (card) => `
        <button class="element-pick" data-action="select-element" data-id="${escapeHtml(card.id)}"
          data-element="${escapeHtml(card.id)}" aria-pressed="${card.id === selected?.id}">
          ${elementIcon(card.id)}
          <span>${escapeHtml(card.name)}</span>
        </button>`,
  ).join("");

  if (selected === undefined) {
    return screenShell({
      top,
      body: `${intro}<div class="element-grid">${row}</div>`,
      scrollKey: "pick",
    });
  }

  const detail = `
      <section class="panel element-detail" data-element="${escapeHtml(selected.id)}">
        <p class="element-detail-name">${escapeHtml(selected.name)}</p>
        <p>${escapeHtml(selected.description ?? "")}</p>
      </section>`;

  return screenShell({
    top,
    body: `${intro}<div class="element-grid">${row}</div>${detail}`,
    scrollKey: "pick",
    actions: `
      <p class="muted seed-info">Seed ${game.startSeed}</p>
      <div class="actions">
        <button class="action-primary" data-action="pick" data-id="${escapeHtml(selected.id)}">Choose ${escapeHtml(selected.name)}</button>
      </div>`,
  });
}
