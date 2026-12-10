import { describe, expect, it } from "vitest";
import { previewCast } from "../../core/scoring";
import type { ShopOffer } from "../../core/run";
import { MODIFIERS } from "../../data/cards/modifiers";
import { createStartingModifierDeck } from "../../data/modifier-deck";
import { modifierHand, numberCards } from "../core/test-helpers";
import {
  applyAssignModifier,
  applyBuy,
  applyFinalize,
  applyNextStage,
  applyPick,
  applyReroll,
  createGame,
  previewOf,
} from "../../state/game";
import type { Game } from "../../state/game";

function started(seed = 123): Game {
  return applyPick(createGame(seed), "fire");
}

function withOffers(game: Game, offers: ShopOffer[]): Game {
  return {
    ...game,
    phase: "shop",
    gold: 100,
    shopOffers: offers,
    stage: game.stage === null ? null : { ...game.stage, status: "cleared" },
  };
}

describe("createGame and applyPick", () => {
  it("starts on the pick phase with both starting decks", () => {
    const game = createGame(42);

    expect(game.phase).toBe("pick");
    expect(game.element).toBe(null);
    expect(game.numberDeck).toHaveLength(14);
    expect(game.modifierDeck).toHaveLength(10);
    expect(game.nextInstanceNumber).toBe(11);
  });

  it("starts the first mob stage with the starting decks", () => {
    const game = started();

    expect(game.phase).toBe("stage");
    expect(game.element?.id).toBe("fire");
    expect(game.stage?.status).toBe("ready");
    expect(game.stage?.numbers).toHaveLength(5);
    expect(game.stage?.modifiers).toHaveLength(5);
    expect(game.stageIndex).toBe(0);
    expect(game.roundNumber).toBe(1);
  });

  it("ignores an unknown element", () => {
    const game = createGame(1);

    expect(applyPick(game, "water")).toBe(game);
  });
});

describe("applyAssignModifier", () => {
  it("swaps a modifier into a slot", () => {
    const game = started();
    const next = applyAssignModifier(game, 4, 0);

    expect(next.stage?.assignments).toEqual([4, 1, 2, 3, 0]);
  });
});

describe("applyFinalize", () => {
  it("records the cast, pays gold and opens the shop on a clear", () => {
    const game = started();
    const easy = { ...game, stage: { ...game.stage!, targetHp: 1 } };
    const next = applyFinalize(easy);

    expect(next.phase).toBe("shop");
    expect(next.stage?.status).toBe("cleared");
    expect(next.lastCast?.score).toBeGreaterThan(0);
    expect(next.gold).toBeGreaterThanOrEqual(15);
    expect(next.shopOffers.length).toBeGreaterThan(0);
  });

  it("ends the run when the last cast does not clear the stage", () => {
    const game = started();
    const hard = {
      ...game,
      stage: { ...game.stage!, targetHp: 1_000_000, castsRemaining: 1 },
    };
    const next = applyFinalize(hard);

    expect(next.phase).toBe("lost");
    expect(next.lastCast).not.toBe(null);
    expect(next.stage?.status).toBe("failed");
  });

  it("does nothing outside a ready stage", () => {
    const game = started();

    expect(applyFinalize({ ...game, phase: "shop" })).toEqual({ ...game, phase: "shop" });
  });
});

describe("previewOf", () => {
  it("uses the same scoring path as the cast preview", () => {
    const game = started();

    expect(previewOf(game)).toEqual(
      previewCast(game.stage!, game.element, MODIFIERS, { gold: game.gold }),
    );
  });

  it("counts the run's gold in the preview and in the finalized cast", () => {
    const game = started();
    const stage = {
      ...game.stage!,
      numbers: numberCards([1, 1, 1, 1, 1]),
      modifiers: modifierHand(["hoard", "hoard", "hoard", "hoard", "hoard"]),
      assignments: [0, 1, 2, 3, 4],
      targetHp: 1000,
    };
    const rich = { ...game, gold: 30, stage };
    const poor = { ...game, gold: 0, stage };

    // three tens of gold, +2 each: 5 × (1 + 6) = 35, and Fire adds 25
    expect(previewOf(rich)?.slotTotal).toBe(35);
    expect(previewOf(poor)?.slotTotal).toBe(5);
    expect(applyFinalize(rich).lastCast?.score).toBe(60);
    expect(applyFinalize(rich).gold).toBe(30);
  });
});

describe("applyReroll", () => {
  it("rebuilds the run with a new seed and the same element before the first cast", () => {
    const game = started(111);
    const next = applyReroll(game, 222);

    expect(next.startSeed).toBe(222);
    expect(next.element?.id).toBe(game.element?.id);
    expect(next.phase).toBe("stage");
    expect(next.modifierDeck).not.toEqual(game.modifierDeck);
  });

  it("does nothing after a cast has been made", () => {
    const game = started(111);
    const after = applyFinalize(game);
    const next = applyReroll(after, 222);

    expect(next).toBe(after);
  });
});

describe("applyBuy", () => {
  const shopGame = (): Game => {
    const game = started();
    const deck = game.modifierDeck;
    const offers: ShopOffer[] = [
      { kind: "addModifier", cardId: "mimic", price: 20 },
      { kind: "upgradeModifier", instanceId: deck[0]!.instanceId, price: 25 },
      { kind: "removeModifier", instanceId: deck[1]!.instanceId, price: 10 },
      { kind: "addNumber", value: 9, price: 20 },
      { kind: "removeLowestNumber", price: 15 },
    ];

    return withOffers(game, offers);
  };

  it("adds a modifier instance and advances the instance number", () => {
    const game = shopGame();
    const next = applyBuy(game, 0);

    expect(next.modifierDeck).toHaveLength(11);
    expect(next.modifierDeck.at(-1)).toEqual({
      instanceId: "m11",
      cardId: "mimic",
      level: 1,
    });
    expect(next.nextInstanceNumber).toBe(12);
    expect(next.gold).toBe(80);
  });

  it("upgrades one owned instance", () => {
    const game = shopGame();
    const next = applyBuy(game, 1);

    expect(next.modifierDeck[0]?.level).toBe(2);
    expect(next.gold).toBe(75);
  });

  it("removes one owned instance", () => {
    const game = shopGame();
    const removed = game.modifierDeck[1]!.instanceId;
    const next = applyBuy(game, 2);

    expect(next.modifierDeck).toHaveLength(9);
    expect(next.modifierDeck.some((instance) => instance.instanceId === removed)).toBe(false);
  });

  it("adds and removes number cards", () => {
    const game = shopGame();
    const added = applyBuy(game, 3);
    const removed = applyBuy(game, 4);

    expect(added.numberDeck).toHaveLength(15);
    expect(removed.numberDeck).toHaveLength(13);
  });

  it("does not buy without enough gold", () => {
    const game = { ...shopGame(), gold: 0 };

    expect(applyBuy(game, 0)).toBe(game);
  });
});

describe("applyNextStage", () => {
  it("starts the next stage with the run's current decks", () => {
    const first = started();
    const game = applyFinalize({ ...first, stage: { ...first.stage!, targetHp: 1 } });
    const next = applyNextStage(game);

    expect(next.phase).toBe("stage");
    expect(next.stageIndex).toBe(1);
    expect(next.stage?.status).toBe("ready");
    expect(next.numberDeck).toEqual(game.numberDeck);
    expect(next.modifierDeck).toEqual(game.modifierDeck);
    expect(next.shopOffers).toEqual([]);
  });

  it("starts a new round after the boss", () => {
    const first = started();
    const game = applyFinalize({
      ...first,
      stageIndex: 2,
      stage: { ...first.stage!, targetHp: 1 },
    });
    const next = applyNextStage(game);

    expect(next.roundNumber).toBe(2);
    expect(next.stageIndex).toBe(0);
  });
});

describe("the starting modifier deck is rolled per game", () => {
  it("is repeatable for a seed and independent between games", () => {
    const a = createGame(1);
    const b = createGame(2);

    expect(a.modifierDeck).not.toBe(createStartingModifierDeck(1));
    expect(a.modifierDeck).toEqual(createStartingModifierDeck(1));
    expect(b.modifierDeck).not.toEqual(a.modifierDeck);
  });
});
