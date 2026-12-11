import type { StageState } from "../../core/types";
import type { Game } from "../../state/game";
import { actionBar } from "../components/action-bar";
import { castPanel } from "../components/cast-panel";
import { lostPanel } from "../components/lost-panel";
import { playerPanel } from "../components/player-panel";
import { tabSection } from "../components/tab-section";
import type { UiState } from "../ui-state";
import { isLocked } from "../ui-state";

// the stage screen (also shown after the run is lost), built from the panels in ui/components.
// Three regions fill the screen height: the player panel on top, the tab section (enemy, combat
// log, decks) which takes the remaining height, then the cast panel. The cast panel is only
// shown with the Enemy tab, so the log and the decks get the whole screen. Finalize Cast sits
// inside the cast panel's projected cast card; once the run is lost there is no projected cast,
// so the "Run over" panel (on every tab) and a New game button take its place.
export function stageScreen(game: Game, stage: StageState, ui: UiState): string {
  const lost = game.phase === "lost";
  const showCast = ui.activeTab === "enemy";
  const actions = actionBar(game, stage, isLocked(ui));

  const cast = showCast
    ? castPanel(game, stage, {
        locked: isLocked(ui),
        selectedModifier: ui.selectedModifier,
        cast: ui.cast,
        deal: ui.deal,
        actions: lost ? "" : actions,
      })
    : "";
  const lostSection = lost ? lostPanel(game, stage) : "";
  const castRegion =
    cast === "" && lostSection === ""
      ? ""
      : `<div class="stage-cast">${cast}${lostSection}</div>`;

  return `
    <div class="stage-screen${castRegion === "" ? " no-cast" : ""}" data-scroll-key="stage">
      <div class="stage-top">
        ${playerPanel(game, ui.menuOpen)}
      </div>

      ${tabSection(game, stage, ui)}

      ${castRegion}
      ${lost ? `<div class="stage-actions">${actions}</div>` : ""}
    </div>`;
}
