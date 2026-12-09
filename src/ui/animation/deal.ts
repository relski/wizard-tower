import type { StageState } from "../../core/types";
import type { Game } from "../../state/game";

// A key for the hand on the table: the stage, the casts left and the cards drawn. It changes when
// a new hand is dealt (after a cast, at the start of a stage, after a reroll) and stays the same
// when only the assignment changes or the screen is drawn again, so a hand is dealt with its
// animation once.
export function handKey(game: Game, stage: StageState): string {
  const numbers = stage.numbers.map((card) => card.value).join(",");
  const modifiers = stage.modifiers.map((card) => `${card.cardId}:${card.level}`).join(",");

  return `${game.roundNumber}/${game.stageIndex}/${stage.castsRemaining}/${numbers}/${modifiers}`;
}
