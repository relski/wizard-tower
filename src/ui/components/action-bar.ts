import { canFinalize } from "../../core/round";
import type { StageState } from "../../core/types";
import type { Game } from "../../state/game";

// Finalize Cast (or New game once the run is lost), pinned at the bottom of the stage screen.
// The button is off while the stage is locked (a cast animation is playing) or when the hands do
// not form a complete cast.
export function actionBar(game: Game, stage: StageState, locked: boolean): string {
  const buttons =
    game.phase === "lost"
      ? `<button class="action-primary" data-action="restart">New game</button>`
      : `<button class="action-primary" data-action="finalize" ${!locked && canFinalize(stage) ? "" : "disabled"}>Finalize Cast</button>`;

  return `<div class="actions">${buttons}</div>`;
}
