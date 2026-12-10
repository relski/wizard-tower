import { describe, expect, it } from "vitest";
import { createShopOffers } from "../../../core/run";
import { MODIFIERS, MODIFIERS_BY_ID } from "../../../data/cards/modifiers";
import { applyAssignModifier, applyFinalize, applyPick, createGame, previewOf } from "../../../state/game";
import type { Game } from "../../../state/game";
import { DEFAULT_TAB } from "../../../ui/components/tab-section";
import { DEFAULT_SHOP_TAB } from "../../../ui/screens/shop-screen";
import type { UiState } from "../../../ui/ui-state";
import { castPanel } from "../../../ui/components/cast-panel";
import { deckPanel } from "../../../ui/components/deck-panel";
import { pickScreen } from "../../../ui/screens/pick-screen";
import { shopScreen } from "../../../ui/screens/shop-screen";
import { startingDecksPopup } from "../../../ui/components/start-popup";
import { playerPanel } from "../../../ui/components/player-panel";
import { THEMES } from "../../../ui/theme";
import { enemyPanel, hpLabel } from "../../../ui/components/enemy-panel";
import { stageScreen } from "../../../ui/screens/stage-screen";
import { toRoman } from "../../../ui/roman";

function started(seed = 123): Game {
  return applyPick(createGame(seed), "fire");
}

function ui(overrides: Partial<UiState> = {}): UiState {
  return {
    cast: null,
    menuOpen: false,
    activeTab: DEFAULT_TAB,
    shopTab: DEFAULT_SHOP_TAB,
    pickElement: null,
    startingDecksOpen: false,
    rerollsLeft: 3,
    selectedModifier: null,
    deal: false,
    ...overrides,
  };
}

function shop(seed = 123): Game {
  const game = started(seed);
  const cleared = applyFinalize({ ...game, stage: { ...game.stage!, targetHp: 1 } });
  const { offers, seed: nextSeed } = createShopOffers(
    cleared.numberDeck,
    cleared.modifierDeck,
    MODIFIERS,
    cleared.seed,
  );

  return { ...cleared, seed: nextSeed, shopOffers: offers, lastCast: null };
}

describe("pickScreen", () => {
  it("shows the four elements and starts on the first", () => {
    const html = pickScreen(createGame(3), ui());

    expect(html).toContain("WIZARD TOWER");
    expect(html).toContain("Fire");
    expect(html).toContain("Ice");
    expect(html).toContain("Lightning");
    expect(html).toContain("Earth");
    expect(html).toContain('data-action="select-element" data-id="fire"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('data-action="pick" data-id="fire"');
  });

  it("shows the picked element's description and Choose button", () => {
    const html = pickScreen(createGame(3), ui({ pickElement: "ice" }));

    expect(html).toContain("frozen for ×3");
    expect(html).toContain('data-id="ice"');
    expect(html).toContain("Choose Ice");
  });
});

describe("startingDecksPopup", () => {
  it("shows both starting decks and the seed, but not the element", () => {
    const game = started(77);
    const html = startingDecksPopup(game, 3);

    expect(html).toContain("Your starting decks");
    expect(html).not.toContain("data-element");
    expect(html).not.toContain("burn stack");
    expect(html).toContain("Number deck · 14 cards");
    expect(html).toContain("Modifier deck · 10 cards");
    expect(html).toContain("Seed 77");
    expect(html).toContain('data-action="start-run"');
    expect(html).toContain('data-action="reroll"');

    for (const instance of game.modifierDeck) {
      expect(html).toContain(MODIFIERS_BY_ID.get(instance.cardId)!.name);
    }
  });

  it("lists the ten distinct starting modifiers, one row per card", () => {
    const html = startingDecksPopup(started(), 3);

    expect(html).toContain("Modifier deck · 10 cards");
    expect(html.match(/class="deck-modifier"/g)).toHaveLength(10);
    expect(html.match(/class="deck-modifier-card"/g)).toHaveLength(10);
    expect(html.match(/deck-modifier-text/g)).toHaveLength(10);
  });

  it("shows the re-roll budget and disables Re-roll when it runs out", () => {
    expect(startingDecksPopup(started(), 3)).toContain("Re-roll (3 left)");

    const none = startingDecksPopup(started(), 0);

    expect(none).toContain("Re-roll (0 left)");
    expect(none).toMatch(/data-action="reroll"[^>]*disabled/);
  });

  it("does not show the first enemy or the first hand", () => {
    const html = startingDecksPopup(started(), 3);

    expect(html).not.toContain("First enemy");
    expect(html).not.toContain("First hand");
  });

  it("renders nothing before the element is chosen", () => {
    expect(startingDecksPopup(createGame(1), 3)).toBe("");
  });
});

describe("playerPanel", () => {
  it("is the element's icon and the game's title, with the menu button at the other end", () => {
    const html = playerPanel(started(), false);

    expect(html).toContain('class="game-emblem" role="img" aria-label="Fire"');
    expect(html).toContain("Wizard Tower");
    expect(html.indexOf("game-emblem")).toBeLessThan(html.indexOf("game-title"));
    expect(html.indexOf("game-title")).toBeLessThan(html.indexOf('data-action="menu"'));
    expect(html).not.toContain("Gold");
    expect(html).not.toContain("element-chip");
  });

  it("puts the color theme first in the menu, before the seed and the sound switch", () => {
    const html = playerPanel(started(77), true);

    expect(html.indexOf("theme-setting")).toBeLessThan(html.indexOf("Seed 77"));
    expect(html.indexOf("Seed 77")).toBeLessThan(html.indexOf('data-action="mute"'));
    expect(html.indexOf('data-action="mute"')).toBeLessThan(html.indexOf('data-action="abandon"'));
  });

  it("offers each named color theme in the menu", () => {
    const html = playerPanel(started(), true);

    expect(html).toContain('label class="theme-setting" for="color-theme"');
    expect(THEMES).toHaveLength(24);

    for (const theme of THEMES) {
      expect(html).toContain(`<option value="${theme.id}"`);
      expect(html).toContain(theme.label);
    }
  });
});

describe("enemyPanel", () => {
  it("shows the round, the stage and the HP as a label and a meter", () => {
    const game = started();
    const stage = { ...game.stage!, rule: null };
    const html = enemyPanel(game, stage, null);

    expect(html).toContain("Round 1 · Stage 1/3");
    expect(html).toContain('class="enemy-stage"');
    expect(html).toContain('class="enemy-name"');
    expect(html).toContain(hpLabel(stage.targetHp, stage.targetHp));
    expect(html).toContain('<label class="enemy-hp" for="stage-hp">');
    expect(html).toContain('<meter id="stage-hp"');
  });

  it("says when there is no stage rule", () => {
    const game = started();
    const html = enemyPanel(game, { ...game.stage!, rule: null }, null);

    expect(html).toContain("No stage rule");
    expect(html).toContain("enemy-rule-none");
    expect(html).not.toContain("Rule:");
  });

  it("shows the stage rule when there is one", () => {
    const game = started();
    const html = enemyPanel(game, { ...game.stage!, rule: { kind: "armor", value: 20 } }, null);

    expect(html).toContain('class="enemy-rule"');
    expect(html).toContain("Rule:");
    expect(html).not.toContain("No stage rule");
  });

  it("shows the cast animation over the picture and shakes it on a hit", () => {
    const game = started();
    const html = enemyPanel(game, game.stage!, {
      total: 42,
      text: "Fire: +25 damage",
      hit: true,
      lit: 5,
      lighting: null,
      fade: true,
    });

    expect(html).toContain("cast-readout");
    expect(html).toContain(">42<");
    expect(html).toContain('class="enemy-image hit"');
  });
});

describe("castPanel", () => {
  it("draws the five number cards and a modifier card under each", () => {
    const game = started();
    const html = castPanel(game, game.stage!);

    expect(html.match(/class="cast-pip"/g)).toHaveLength(5);
    expect(html.match(/class="number-card"/g)).toHaveLength(5);
    expect(html.match(/data-action="select-modifier"/g)).toHaveLength(5);
    expect(html).not.toContain('data-action="assign-slot"');
    expect(html).toContain("Projected cast");
  });

  it("writes the numbers as Roman numerals", () => {
    const game = started();
    const html = castPanel(game, game.stage!);

    for (const card of game.stage!.numbers) {
      expect(html).toContain(`number-card-value">${toRoman(card.value)}<`);
    }
  });

  it("lists the modifier cards in slot order", () => {
    const game = applyAssignModifier(started(), 0, 3);
    const html = castPanel(game, game.stage!);
    const order = [...html.matchAll(/data-index="(\d)"/g)].map((match) => match[1]);

    expect(game.stage!.assignments).toEqual([3, 1, 2, 0, 4]);
    expect(order).toEqual(["3", "1", "2", "0", "4"]);
  });

  it("breaks the projected cast into the slot total and the element's bonus", () => {
    const game = started();
    const html = castPanel(game, game.stage!);

    expect(html).toMatch(/projected-chip">\d+ \+ 25 Fire</);
  });

  it("puts the given actions inside the projected cast card", () => {
    const game = started();
    const html = castPanel(game, game.stage!, { actions: '<div class="actions">ACTIONS</div>' });

    expect(html).toContain("ACTIONS");
    expect(html.indexOf("ACTIONS")).toBeGreaterThan(html.indexOf("Projected cast"));
  });

  it("deals the number cards first, then the modifier cards, when a hand was just dealt", () => {
    const game = started();
    const html = castPanel(game, game.stage!, { deal: true });
    const indexes = (kind: string): number[] =>
      [...html.matchAll(new RegExp(`class="${kind}-card[^"]* deal" style="--deal-index: (\\d+)"`, "g"))].map(
        (match) => Number(match[1]),
      );

    expect(indexes("number")).toEqual([0, 1, 2, 3, 4]);
    expect(indexes("modifier")).toEqual([5, 6, 7, 8, 9]);
    expect(castPanel(game, game.stage!)).not.toContain("deal");
  });

  it("frames each number with its link and modifier in one column", () => {
    const game = started();
    const html = castPanel(game, game.stage!);
    const preview = previewOf(game)!;

    expect(html.match(/class="slot-column"/g)).toHaveLength(5);
    expect(html.match(/class="slot-link[ "]/g)).toHaveLength(5);

    // inside a column: the number card, then the link, then the modifier card
    const column = html.slice(html.indexOf('class="slot-column"'));

    expect(column.indexOf("number-card")).toBeLessThan(column.indexOf("slot-link"));
    expect(column.indexOf("slot-link")).toBeLessThan(column.indexOf("modifier-card"));

    // the link carries each slot's projected damage
    for (const slot of preview.slots) {
      expect(html).toContain(`slot-link-chip">↓ ${slot.damage}<`);
    }
  });

  it("marks the columns and modifier cards so a card can be dragged to another column", () => {
    const game = applyAssignModifier(started(), 0, 3);
    const html = castPanel(game, game.stage!);
    const columns = [...html.matchAll(/class="slot-column" data-slot="(\d)"/g)].map((match) => match[1]);
    const modifiers = [...html.matchAll(/data-modifier="(\d)"/g)].map((match) => match[1]);

    expect(columns).toEqual(["0", "1", "2", "3", "4"]);
    // in slot order, so the modifier moved to slot 3 is the fourth card
    expect(modifiers).toEqual(["3", "1", "2", "0", "4"]);
    expect(castPanel(game, game.stage!, { selectedModifier: 1 }).match(/data-modifier=/g)).toHaveLength(5);
  });

  it("lights the selected column and dims the others, and explains the modifier", () => {
    const game = started();
    const html = castPanel(game, game.stage!, { selectedModifier: 2 });

    expect(html.match(/slot-column is-selected/g)).toHaveLength(1);
    expect(html.match(/slot-column is-dimmed/g)).toHaveLength(4);
    expect(html).toContain('class="slot-effect" style="--column: 2"');

    const plain = castPanel(game, game.stage!);

    expect(plain).not.toContain("is-dimmed");
    expect(plain).not.toContain("slot-effect");
  });

  it("glows the columns left to right while a cast adds up, and fades them all together", () => {
    const game = started();
    const view = { total: 30, text: "Amplify", hit: false, lit: 3, lighting: 2 as number | null, fade: false };
    const adding = castPanel(game, game.stage!, { cast: view, locked: true });

    // the first three columns glow, the third one has just flared up, the others are plain
    expect(adding.match(/slot-column is-lit/g)).toHaveLength(3);
    expect(adding.match(/is-lighting/g)).toHaveLength(1);
    expect(adding).toMatch(/slot-column is-lit is-lighting" data-slot="2"/);
    expect(adding).not.toContain("is-fading");
    expect(adding).toMatch(/class="slot-column" data-slot="3"/);

    // once the damage is totaled, every glowing column fades at the same time
    const totaled = castPanel(game, game.stage!, {
      cast: { ...view, lit: 5, lighting: null, fade: true },
      locked: true,
    });

    expect(totaled.match(/slot-column is-lit is-fading"/g)).toHaveLength(5);
    expect(totaled).not.toContain("is-lighting");

    // no cast animation, no glow
    expect(castPanel(game, game.stage!)).not.toContain("is-lit");
  });

  it("does not explain a modifier while a cast plays", () => {
    const game = started();

    expect(castPanel(game, game.stage!, { selectedModifier: 2, locked: true })).not.toContain(
      "slot-effect",
    );
  });

  it("swaps instead of selecting once a modifier is selected", () => {
    const game = started();
    const html = castPanel(game, game.stage!, { selectedModifier: 2 });

    expect(html.match(/data-action="assign-slot"/g)).toHaveLength(4);
    expect(html.match(/data-action="select-modifier"/g)).toHaveLength(1);
    expect(html).toContain('aria-pressed="true"');
  });

  it("marks the selected modifier and disables taps while locked", () => {
    const game = started();
    const selected = castPanel(game, game.stage!, { selectedModifier: 2 });
    const locked = castPanel(game, game.stage!, { locked: true });

    expect(selected).toContain('aria-pressed="true"');
    expect(locked).toContain("disabled");
  });

  it("has no hint box", () => {
    const game = started();

    expect(castPanel(game, game.stage!)).not.toContain("cast-hint");
    expect(castPanel(game, game.stage!, { selectedModifier: 2 })).not.toContain("cast-hint");
  });
});

describe("stageScreen", () => {
  it("puts Finalize Cast inside the projected cast card", () => {
    const game = started();
    const html = stageScreen(game, game.stage!, ui());

    expect(html).toContain('data-action="finalize"');
    expect(html.indexOf('data-action="finalize"')).toBeGreaterThan(html.indexOf("Projected cast"));
    expect(html).not.toContain("stage-actions");
  });

  it("hides the cast panel on the log and decks tabs", () => {
    const game = started();

    for (const activeTab of ["log", "decks"] as const) {
      const html = stageScreen(game, game.stage!, ui({ activeTab }));

      expect(html).not.toContain("Projected cast");
      expect(html).not.toContain('data-action="finalize"');
      expect(html).toContain("no-cast");
    }

    expect(stageScreen(game, game.stage!, ui())).not.toContain("no-cast");
  });

  it("keeps the Run over panel and New game on every tab once the run is lost", () => {
    const game = started();
    const stage = {
      ...game.stage!,
      status: "failed" as const,
      numbers: [],
      modifiers: [],
      assignments: [],
    };
    const html = stageScreen({ ...game, phase: "lost", stage }, stage, ui({ activeTab: "log" }));

    expect(html).toContain("Run over");
    expect(html).toContain('data-action="restart"');
    expect(html).not.toContain('class="cast-panel"');
  });

  it("puts New game under the Run over panel once the run is lost", () => {
    const game = started();
    const stage = {
      ...game.stage!,
      status: "failed" as const,
      numbers: [],
      modifiers: [],
      assignments: [],
    };
    const html = stageScreen({ ...game, phase: "lost", stage }, stage, ui());

    expect(html).toContain("Run over");
    expect(html).toContain('data-action="restart"');
    expect(html).not.toContain('data-action="finalize"');
    expect(html).not.toContain("Projected cast");
  });
});

describe("deckPanel", () => {
  it("shows the number deck as one card per value with its copies", () => {
    const game = started();
    const html = deckPanel(game);

    expect(html).toContain("Number deck · 14 cards");
    expect(html).not.toContain("deck-row");
    // the starting deck has seven values, two copies each
    expect(html.match(/class="deck-number"/g)).toHaveLength(7);
    expect(html.match(/deck-badge">×2</g)).toHaveLength(7);
    expect(html).toContain(`number-card-value">${toRoman(1)}<`);
    expect(html).toContain(`number-card-value">${toRoman(7)}<`);
  });

  it("shows the modifier deck as one card per owned instance with its level and effect", () => {
    const game = started();
    const html = deckPanel(game);

    expect(html).toContain("Modifier deck · 10 cards");
    expect(html.match(/class="deck-modifier"/g)).toHaveLength(game.modifierDeck.length);
    expect(html).toContain(MODIFIERS_BY_ID.get(game.modifierDeck[0]!.cardId)!.name);
    expect(html).toContain("Lv 1");
    expect(html).toContain("deck-modifier-text");
  });
});

describe("shopScreen", () => {
  it("shows the offers, gold and the next stage button", () => {
    const game = shop();
    const html = shopScreen(game, ui());

    expect(html).toContain("Shop");
    expect(html).toContain(`</span>${game.gold}</span>`);
    expect(html).toContain("gold");
    expect(html).toContain('data-action="buy"');
    expect(html).toContain("Next stage");
    expect(html).toContain('data-action="shop-tab" data-tab="buy"');
  });

  it("offers the next round after the boss", () => {
    const game = { ...shop(), stageIndex: 2 };
    const html = shopScreen(game, ui());

    expect(html).toContain("Round 1 cleared. Prepare for Round 2.");
    expect(html).toContain("Begin Round 2");
  });

  it("shows the decks tab", () => {
    const game = shop();
    const html = shopScreen(game, ui({ shopTab: "decks" }));

    expect(html).toContain("Your decks");
    expect(html).toContain("Number deck · 14 cards");
  });

  it("shows Sold out when every offer has been bought", () => {
    const game = { ...shop(), shopOffers: [] };

    expect(shopScreen(game, ui())).toContain("Sold out.");
  });
});
