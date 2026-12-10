import { describe, expect, it } from "vitest";
import { createShopOffers } from "../../core/run";
import { MODIFIERS } from "../../data/cards/modifiers";
import { BOSS_RULES } from "../../data/stages/bosses";
import { applyFinalize, applyPick, createGame } from "../../state/game";
import type { Game } from "../../state/game";
import { SAVE_VERSION, deserializeGame, isSaveable, serializeGame } from "../../state/save";

function started(seed = 123): Game {
  return applyPick(createGame(seed), "fire");
}

function inShop(game: Game): Game {
  const cleared = applyFinalize({ ...game, stage: { ...game.stage!, targetHp: 1 } });
  const { offers, seed } = createShopOffers(
    cleared.numberDeck,
    cleared.modifierDeck,
    MODIFIERS,
    cleared.seed,
  );

  return { ...cleared, seed, shopOffers: offers, lastCast: null };
}

describe("save version", () => {
  it("is version 3", () => {
    expect(SAVE_VERSION).toBe(3);
  });

  it("saves only a run in progress", () => {
    const game = createGame(1);

    expect(isSaveable(game)).toBe(false);
    expect(isSaveable(started())).toBe(true);
    expect(isSaveable(inShop(started()))).toBe(true);

    const lost = { ...started(), phase: "lost" as const };

    expect(isSaveable(lost)).toBe(false);
  });
});

describe("serializeGame and deserializeGame", () => {
  it("round-trips a stage run without changing the game", () => {
    const game = started(321);
    const saved = serializeGame(game, 1_700_000_000_000);
    const loaded = deserializeGame(JSON.parse(JSON.stringify(saved)));

    expect(loaded).toEqual(game);
  });

  it("round-trips a run using each boss rule", () => {
    for (const rule of BOSS_RULES) {
      const game = started(321);

      if (game.stage === null) {
        throw new Error("Expected a started run to have a stage");
      }

      game.stage.rule = rule;
      const loaded = deserializeGame(JSON.parse(JSON.stringify(serializeGame(game, 1))));

      expect(loaded?.stage?.rule).toEqual(rule);
    }
  });

  it("round-trips a shop run with its offers", () => {
    const game = inShop(started(654));
    const loaded = deserializeGame(JSON.parse(JSON.stringify(serializeGame(game, 1))));

    expect(loaded).toEqual(game);
    expect(loaded?.shopOffers).toEqual(game.shopOffers);
  });

  it("does not keep the last cast report or more than the newest log lines", () => {
    const game = started();

    game.log = Array.from({ length: 400 }, (_, index) => `line ${index}`);
    game.lastCast = {
      before: game,
      castNumber: 1,
      trace: [],
      score: 0,
      targetHp: 1,
      damageBefore: 0,
      damageAfter: 0,
    };

    const saved = serializeGame(game, 1);
    const loaded = deserializeGame(saved);

    expect(saved.game.log).toHaveLength(200);
    expect(loaded?.lastCast).toBe(null);
    expect(loaded?.log.at(-1)).toBe("line 399");
  });

  it("rejects a version 2 save", () => {
    const saved = serializeGame(started(), 1);
    const old = { ...saved, version: 2 };

    expect(deserializeGame(old)).toBe(null);
  });

  it("rejects damaged or edited data instead of crashing", () => {
    const saved = serializeGame(started(), 1);
    const raw = JSON.parse(JSON.stringify(saved));
    const broken = (change: (game: Record<string, unknown>) => void) => {
      const copy = JSON.parse(JSON.stringify(raw));

      change(copy.game as Record<string, unknown>);

      return deserializeGame(copy);
    };

    expect(deserializeGame(null)).toBe(null);
    expect(deserializeGame("nope")).toBe(null);
    expect(deserializeGame({ ...raw, version: "3" })).toBe(null);
    expect(broken((game) => (game.element = "water"))).toBe(null);
    expect(broken((game) => (game.roundNumber = 0))).toBe(null);
    expect(broken((game) => (game.gold = -1))).toBe(null);
    expect(broken((game) => (game.numberDeck = []))).toBe(null);
    expect(broken((game) => (game.nextInstanceNumber = 1))).toBe(null);
    expect(broken((game) => (game.stage = null))).toBe(null);
    expect(broken((game) => ((game.stage as Record<string, unknown>).seed = "x"))).toBe(null);
  });

  it("rejects a modifier with an unknown definition", () => {
    const saved = serializeGame(started(), 1);

    saved.game.modifierDeck[0] = { instanceId: "m1", cardId: "unknown", level: 1 };

    expect(deserializeGame(saved)).toBe(null);
  });

  it("rejects an assignment that is not a permutation", () => {
    const saved = serializeGame(started(), 1);

    if (saved.game.stage !== null) {
      saved.game.stage.assignments = [0, 0, 1, 2, 3];
    }

    expect(deserializeGame(saved)).toBe(null);
  });

  it("rejects a stage screen showing a cleared stage and a shop showing a ready one", () => {
    const stage = serializeGame(started(), 1);
    const shop = serializeGame(inShop(started()), 1);

    if (stage.game.stage !== null) {
      stage.game.stage.status = "cleared";
    }

    if (shop.game.stage !== null) {
      shop.game.stage.status = "ready";
    }

    expect(deserializeGame(stage)).toBe(null);
    expect(deserializeGame(shop)).toBe(null);
  });
});
