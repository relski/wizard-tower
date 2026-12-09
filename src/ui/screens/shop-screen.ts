import { describeOffer } from "../../core/run";
import { MODIFIERS_BY_ID, describeModifier } from "../../data/cards/modifiers";
import { BOSS_STAGE_INDEX, STAGES_PER_ROUND } from "../../data/stages/rounds";
import type { Game } from "../../state/game";
import type { ShopOffer } from "../../core/run";
import { deckPanel } from "../components/deck-panel";
import { playerPanel } from "../components/player-panel";
import { escapeHtml } from "../html";
import { icon } from "../icons";
import type { IconName } from "../icons";
import type { UiState } from "../ui-state";
import { screenShell } from "./screen-shell";

export type ShopTab = "buy" | "decks";

// the tab the shop opens on. The UI goes back to it when the shop is left.
export const DEFAULT_SHOP_TAB: ShopTab = "buy";

const TABS: readonly { name: ShopTab, label: string, icon: IconName }[] = [
  { name: "buy", label: "Buy", icon: "buy" },
  { name: "decks", label: "Decks", icon: "cards" },
];

// "Enemy 1", "Enemy 2" and so on for the mobs of a round, then "Boss" for the last stage
function stageLabel(index: number): string {
  return index === BOSS_STAGE_INDEX ? "Boss" : `Enemy ${index + 1}`;
}

export function isShopTab(value: unknown): value is ShopTab {
  return TABS.some((tab) => tab.name === value);
}

type StepStatus = "complete" | "next" | "upcoming";

// the icon of a step: a check once it is cleared, otherwise the boss's crown, the next round's
// lock (open once the boss is beaten), or an enemy for the mob stages
function stepIcon(index: number, status: StepStatus): IconName {
  if (status === "complete") {
    return "check";
  }

  if (index === BOSS_STAGE_INDEX) {
    return "crown";
  }

  if (index === STAGES_PER_ROUND) {
    return status === "next" ? "unlock" : "lock";
  }

  return "enemy";
}

// The tower progression: a titled panel with the stages of this round and then the next round,
// as icons on a horizontal bar.
function roundProgress(game: Game, startsNextRound: boolean): string {
  const stepCount = STAGES_PER_ROUND + 1;

  const statuses: StepStatus[] = Array.from({ length: stepCount }, (_, index) => {
    if (index === STAGES_PER_ROUND) {
      return startsNextRound ? "next" : "upcoming";
    }

    if (startsNextRound || index <= game.stageIndex) {
      return "complete";
    }

    return index === game.stageIndex + 1 ? "next" : "upcoming";
  });

  const completeCount = statuses.filter((status) => status === "complete").length;
  const fill = Math.max(0, completeCount - 1) / (stepCount - 1);

  const steps = statuses
    .map((status, index) => {
      const label = index === STAGES_PER_ROUND ? "Next Round" : stageLabel(index);

      return `
      <li class="tower-step is-${status}"${status === "next" ? ` aria-current="step"` : ""}>
        <span class="tower-node" aria-hidden="true">${icon(stepIcon(index, status))}</span>
        <span class="tower-label">${label}</span>
        <span class="sr-only">${status === "next" ? "Next" : status}</span>
      </li>`;
    })
    .join("");

  return `
    <section class="panel tower-progress-panel" aria-labelledby="tower-progress-title">
      <div class="tower-head">
        <h2 id="tower-progress-title">Tower progression</h2>
        <span class="muted">Round ${game.roundNumber}</span>
      </div>
      <ol class="tower-progress" style="--steps: ${stepCount}; --fill: ${fill.toFixed(3)}">${steps}</ol>
    </section>`;
}

function instanceName(game: Game, instanceId: string): string {
  const instance = game.modifierDeck.find((candidate) => candidate.instanceId === instanceId);
  const definition = instance === undefined ? undefined : MODIFIERS_BY_ID.get(instance.cardId);

  return definition?.name ?? "modifier";
}

// the name line of an offer, with the card or instance it affects
function offerTitle(game: Game, offer: ShopOffer): string {
  switch (offer.kind) {
    case "addModifier": {
      const definition = MODIFIERS_BY_ID.get(offer.cardId);
      const effect = definition === undefined ? "" : describeModifier(definition, 1);

      return `${definition?.name ?? offer.cardId}${effect === "" ? "" : `: ${effect}`}`;
    }
    case "upgradeModifier": {
      const instance = game.modifierDeck.find(
        (candidate) => candidate.instanceId === offer.instanceId,
      );

      return instance === undefined
        ? "Upgrade a modifier"
        : `Upgrade ${instanceName(game, offer.instanceId)} Lv ${instance.level} → ${instance.level + 1}`;
    }
    case "removeModifier":
      return `Remove ${instanceName(game, offer.instanceId)}`;
    default:
      return describeOffer(offer);
  }
}

function buyTab(game: Game, startsNextRound: boolean): string {
  const offers =
    game.shopOffers.length === 0
      ? `<p class="muted">Sold out.</p>`
      : game.shopOffers
          .map((offer, index) => {
            const disabled = game.gold < offer.price ? "disabled" : "";

            return `
        <button class="choice" data-action="buy" data-index="${index}" ${disabled}>
          <span class="slot-name">${offer.price} gold</span>
          <span class="slot-text">${escapeHtml(offerTitle(game, offer))}</span>
        </button>`;
          })
          .join("");

  const intro = startsNextRound
    ? `Round ${game.roundNumber} cleared. Prepare for Round ${game.roundNumber + 1}.`
    : `Round ${game.roundNumber} · Stage ${game.stageIndex + 1}/${STAGES_PER_ROUND} cleared.`;

  return `
    <section class="panel">
      <div class="shop-head">
        <h2>Shop</h2>
        <span class="gold">${icon("coin")}<span class="sr-only">Gold </span>${game.gold}</span>
      </div>
      <p class="muted">${intro}</p>
      <div class="choices">${offers}</div>
    </section>`;
}

// the content of the selected tab
function tabContent(tab: ShopTab, game: Game, startsNextRound: boolean): string {
  switch (tab) {
    case "buy":
      return buyTab(game, startsNextRound);
    case "decks":
      return deckPanel(game);
  }
}

// The shop: the player panel and two tabs on top, the selected tab's content in the
// scrolling middle, and Next stage (or Begin Round) pinned at the bottom.
export function shopScreen(game: Game, ui: UiState): string {
  const startsNextRound = game.stageIndex === BOSS_STAGE_INDEX;
  const active = ui.shopTab;

  const tabs = TABS.map((tab) => {
    const selected = tab.name === active;

    return `
        <button class="tab" role="tab" id="shop-tab-${tab.name}" data-action="shop-tab" data-tab="${tab.name}"
          aria-selected="${selected}" aria-controls="screen-body">${icon(tab.icon)}<span>${tab.label}</span></button>`;
  }).join("");

  return screenShell({
    top: `${playerPanel(game, ui.menuOpen)}
      <div class="tabs" role="tablist" aria-label="Shop">${tabs}
      </div>`,
    body: tabContent(active, game, startsNextRound),
    scrollKey: `shop-${active}`,
    actions: `
      ${roundProgress(game, startsNextRound)}
      <div class="actions">
        <button class="action-primary" data-action="next">
          ${startsNextRound ? `Begin Round ${game.roundNumber + 1}` : "Next stage"}
        </button>
      </div>`,
  });
}
