import { describe, expect, it } from "vitest";
import { applyAssignModifier, applyFinalize, applyPick, createGame } from "../../state/game";
import { handKey } from "../../ui/animation/deal";

function started() {
  return applyPick(createGame(123), "fire");
}

describe("handKey", () => {
  it("stays the same when only the assignment changes", () => {
    const game = started();
    const swapped = applyAssignModifier(game, 0, 3);

    expect(handKey(swapped, swapped.stage!)).toBe(handKey(game, game.stage!));
  });

  it("changes when a cast deals a new hand", () => {
    const game = started();
    const after = applyFinalize({ ...game, stage: { ...game.stage!, targetHp: 100000 } });

    expect(after.stage!.status).toBe("ready");
    expect(handKey(after, after.stage!)).not.toBe(handKey(game, game.stage!));
  });
});
