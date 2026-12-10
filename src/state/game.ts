import { createStage, finalizeCast } from "../core/round";
import { pickRandom, randomInteger } from "../core/rng";
import { describeRule } from "../core/rules";
import {
  addModifierInstance,
  addNumberCard,
  createShopOffers,
  removeLowestNumberCard,
  removeModifier,
  stageClearGold,
  upgradeModifier,
} from "../core/run";
import type { ShopOffer } from "../core/run";
import { previewCast } from "../core/scoring";
import { assignModifier as assignModifierInState } from "../core/round";
import type {
  CastPreview,
  ElementDefinition,
  ModifierInstance,
  NumberCard,
  StageConfig,
  StageSetup,
  StageState,
  TraceStep,
} from "../core/types";
import { ELEMENTS } from "../data/cards/elements";
import { MODIFIERS, MODIFIERS_BY_ID } from "../data/cards/modifiers";
import { createStartingModifierDeck, nextInstanceNumberFor } from "../data/modifier-deck";
import { createStartingNumberDeck } from "../data/number-deck";
import { BOSS_RULES } from "../data/stages/bosses";
import {
  BOSS_POOL,
  BOSS_STAGE_INDEX,
  MOB_POOL,
  STAGES_PER_ROUND,
} from "../data/stages/rounds";
import { MAX_MODIFIER_LEVEL, MIN_DECK_SIZE } from "../data/tuning";
import { loadSavedGame, persistGame } from "./save-storage";

// "pick": choosing the starting element, "stage": playing a stage,
// "shop": spending gold before the next stage, "lost": a stage was failed
export type Phase = "pick" | "stage" | "shop" | "lost";

export type Game = {
  phase: Phase;
  startSeed: number;             // shown in the UI so a run can be repeated
  seed: number;                  // RNG state outside of a stage
  roundNumber: number;           // current round, starting at 1
  stageIndex: number;            // the stage of the round: the mobs first, the boss last
  element: ElementDefinition | null; // immutable for the run
  numberDeck: NumberCard[];
  modifierDeck: ModifierInstance[];
  nextInstanceNumber: number;    // the next instanceId a shop purchase should use
  gold: number;
  stage: StageState | null;      // null while picking the element
  shopOffers: ShopOffer[];
  lastCast: CastReport | null;   // the latest finalize, for the UI to replay (never saved)
  log: string[];
};

// What the UI needs to replay a cast: the trace and score, and the game as it was just before the
// finalize (so the stage screen stays put while the animation plays). Never saved.
export type CastReport = {
  before: Game;                  // the game just before the finalize; its own lastCast is null
  castNumber: number;
  trace: TraceStep[];
  score: number;
  targetHp: number;
  damageBefore: number;          // the stage's total damage before this cast
  damageAfter: number;           // and after it
};

// pure functions: each takes a game and returns the next one

export function createGame(seed: number): Game {
  const modifierDeck = createStartingModifierDeck(seed);

  return {
    phase: "pick",
    startSeed: seed,
    seed,
    roundNumber: 1,
    stageIndex: 0,
    element: null,
    numberDeck: createStartingNumberDeck(),
    modifierDeck,
    nextInstanceNumber: nextInstanceNumberFor(modifierDeck),
    gold: 0,
    stage: null,
    shopOffers: [],
    lastCast: null,
    log: ["Choose your element."],
  };
}

function stageIntro(config: StageSetup, index: number, roundNumber: number): string[] {
  const lines = [
    `Round ${roundNumber} · Stage ${index + 1}/${STAGES_PER_ROUND}: ${config.name} (HP ${config.hp}, ${config.casts} casts)`,
  ];

  if (config.rule !== null) {
    lines.push(`Rule: ${describeRule(config.rule)}`);
  }

  return lines;
}

function startStage(
  stageIndex: number,
  roundNumber: number,
  numberDeck: readonly NumberCard[],
  modifierDeck: readonly ModifierInstance[],
  seed: number,
  previousEnemy: string | null,
): { config: StageSetup; stage: StageState; seed: number } {
  if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex > BOSS_STAGE_INDEX) {
    throw new Error(`There is no stage ${stageIndex} in a round`);
  }

  // The last stage of a round is a boss. Every other stage is a random mob from the shared pool,
  // never the one just fought. The picks use the seed, so a run can be repeated.
  let pool: readonly StageConfig[] = BOSS_POOL;

  if (stageIndex !== BOSS_STAGE_INDEX) {
    const others = MOB_POOL.filter((mob) => mob.name !== previousEnemy);

    pool = others.length > 0 ? others : MOB_POOL;
  }

  const enemy = pickRandom(pool, seed);
  const definition: StageConfig = enemy.value;
  const baseHp = randomInteger(definition.hp.minValue, definition.hp.maxValue, enemy.seed);
  let nextSeed = baseHp.seed;
  let hp = baseHp.value;

  for (let round = 1; round < roundNumber; round++) {
    const growth = randomInteger(
      definition.hpGrowthPerRound.minValue,
      definition.hpGrowthPerRound.maxValue,
      nextSeed,
    );
    hp += growth.value;
    nextSeed = growth.seed;
  }

  let rule = definition.rule;

  if (stageIndex === BOSS_STAGE_INDEX) {
    const bossRule = pickRandom(BOSS_RULES, nextSeed);
    rule = bossRule.value;
    nextSeed = bossRule.seed;
  }

  const config: StageSetup = {
    name: definition.name,
    hp,
    casts: definition.casts,
    rule,
  };

  return {
    config,
    stage: createStage(config, numberDeck, modifierDeck, nextSeed),
    seed: nextSeed,
  };
}

function formatStep(step: TraceStep): string {
  return `  ${step.source}: ${step.description} → ${step.total}`;
}

// choose the starting element: the first stage begins with the starting decks
export function applyPick(game: Game, elementId: string): Game {
  if (game.phase !== "pick") {
    return game;
  }

  const element = ELEMENTS.find((card) => card.id === elementId);

  if (element === undefined) {
    return game;
  }

  const firstStage = startStage(
    0,
    1,
    game.numberDeck,
    game.modifierDeck,
    game.seed,
    null,
  );

  return {
    ...game,
    phase: "stage",
    seed: firstStage.seed,
    stageIndex: 0,
    roundNumber: 1,
    element,
    stage: firstStage.stage,
    lastCast: null,
    log: [
      ...game.log,
      `You chose ${element.name}.`,
      "Each cast draws five numbers and five modifiers. Pair them, then finalize.",
      ...stageIntro(firstStage.config, 0, 1),
    ],
  };
}

// Re-rolls the run with a fresh seed and the same element. Only possible while nothing has been
// played yet: before the first finalize of the first stage.
export function applyReroll(game: Game, seed: number): Game {
  const stage = game.stage;

  if (
    game.phase !== "stage" ||
    game.element === null ||
    stage === null ||
    game.roundNumber !== 1 ||
    game.stageIndex !== 0 ||
    stage.castNumber !== 1 ||
    stage.totalDamage > 0 ||
    stage.numberDiscardPile.length > 0 ||
    stage.modifierDiscardPile.length > 0
  ) {
    return game;
  }

  return applyPick(createGame(seed), game.element.id);
}

// the shop opens after every cleared stage, the boss included
function enterShop(game: Game): Game {
  const shop = createShopOffers(
    game.numberDeck,
    game.modifierDeck,
    MODIFIERS,
    game.seed,
  );

  return {
    ...game,
    phase: "shop",
    seed: shop.seed,
    shopOffers: shop.offers,
    log: [...game.log, `You enter the shop with ${game.gold} gold.`],
  };
}

export function applyAssignModifier(game: Game, modifierIndex: number, slotIndex: number): Game {
  if (game.phase !== "stage" || game.stage === null || game.stage.status !== "ready") {
    return game;
  }

  return {
    ...game,
    stage: assignModifierInState(game.stage, modifierIndex, slotIndex),
  };
}

export function applyFinalize(game: Game): Game {
  if (game.phase !== "stage" || game.stage === null || game.stage.status !== "ready") {
    return game;
  }

  const castNumber = game.stage.castNumber;
  const result = finalizeCast(game.stage, game.element, MODIFIERS, { gold: game.gold });
  const stage = result.nextState;
  const lastStage = game.stageIndex === BOSS_STAGE_INDEX;

  // the UI replays the cast from this; the copy of the game must not hold the previous report
  const report: CastReport = {
    before: { ...game, lastCast: null },
    castNumber,
    trace: result.trace,
    score: result.score,
    targetHp: stage.targetHp,
    damageBefore: game.stage.totalDamage,
    damageAfter: stage.totalDamage,
  };

  const lines = [
    `Cast ${castNumber}`,
    ...result.trace.map(formatStep),
    `Cast ${castNumber} deals ${result.score} damage.`,
    `Damage: ${stage.totalDamage} / ${stage.targetHp}`,
  ];

  const next: Game = { ...game, stage, lastCast: report };

  if (stage.status === "failed") {
    lines.push("Out of casts. The run is over.");
    return { ...next, phase: "lost", log: [...game.log, ...lines] };
  }

  if (stage.status === "cleared") {
    // every cleared stage pays gold, the boss included
    const earned = stageClearGold(stage.castsRemaining);

    if (lastStage) {
      lines.push(
        `${stage.name} is down. You earn ${earned} gold.`,
        `Round ${game.roundNumber} cleared. Visit the shop before Round ${game.roundNumber + 1}.`,
      );

      return enterShop({
        ...next,
        gold: game.gold + earned,
        seed: stage.seed,
        log: [...game.log, ...lines],
      });
    }

    lines.push(`${stage.name} is down. You earn ${earned} gold.`);

    return enterShop({
      ...next,
      gold: game.gold + earned,
      seed: stage.seed,
      log: [...game.log, ...lines],
    });
  }

  return { ...next, log: [...game.log, ...lines] };
}

function modifierName(cardId: string): string {
  return MODIFIERS_BY_ID.get(cardId)?.name ?? cardId;
}

export function applyBuy(game: Game, index: number): Game {
  if (game.phase !== "shop") {
    return game;
  }

  const offer = game.shopOffers[index];

  if (offer === undefined || game.gold < offer.price) {
    return game;
  }

  const remaining = game.shopOffers.filter((_, i) => i !== index);

  switch (offer.kind) {
    case "addModifier": {
      if (!MODIFIERS_BY_ID.has(offer.cardId)) {
        return game;
      }

      const instanceId = `m${game.nextInstanceNumber}`;

      return {
        ...game,
        modifierDeck: addModifierInstance(game.modifierDeck, offer.cardId, instanceId),
        nextInstanceNumber: game.nextInstanceNumber + 1,
        gold: game.gold - offer.price,
        shopOffers: remaining,
        log: [
          ...game.log,
          `You add ${modifierName(offer.cardId)} (level 1) to your modifier deck for ${offer.price} gold.`,
        ],
      };
    }

    case "upgradeModifier": {
      const instance = game.modifierDeck.find(
        (candidate) => candidate.instanceId === offer.instanceId,
      );

      if (instance === undefined || instance.level >= MAX_MODIFIER_LEVEL) {
        return game;
      }

      return {
        ...game,
        modifierDeck: upgradeModifier(game.modifierDeck, offer.instanceId),
        gold: game.gold - offer.price,
        shopOffers: remaining,
        log: [
          ...game.log,
          `You upgrade ${modifierName(instance.cardId)} to level ${instance.level + 1} for ${offer.price} gold.`,
        ],
      };
    }

    case "removeModifier": {
      const instance = game.modifierDeck.find(
        (candidate) => candidate.instanceId === offer.instanceId,
      );

      if (instance === undefined || game.modifierDeck.length <= MIN_DECK_SIZE) {
        return game;
      }

      return {
        ...game,
        modifierDeck: removeModifier(game.modifierDeck, offer.instanceId),
        gold: game.gold - offer.price,
        shopOffers: remaining,
        log: [
          ...game.log,
          `You remove ${modifierName(instance.cardId)} from your modifier deck for ${offer.price} gold.`,
        ],
      };
    }

    case "addNumber":
      return {
        ...game,
        numberDeck: addNumberCard(game.numberDeck, offer.value),
        gold: game.gold - offer.price,
        shopOffers: remaining,
        log: [
          ...game.log,
          `You add a ${offer.value} card to your number deck for ${offer.price} gold.`,
        ],
      };

    case "removeLowestNumber": {
      if (game.numberDeck.length <= MIN_DECK_SIZE) {
        return game;
      }

      return {
        ...game,
        numberDeck: removeLowestNumberCard(game.numberDeck),
        gold: game.gold - offer.price,
        shopOffers: remaining,
        log: [
          ...game.log,
          `You remove your lowest number card for ${offer.price} gold.`,
        ],
      };
    }
  }
}

// leaving the shop starts the next stage with the run's decks
export function applyNextStage(game: Game): Game {
  if (game.phase !== "shop") {
    return game;
  }

  const startsNextRound = game.stageIndex === BOSS_STAGE_INDEX;
  const roundNumber = startsNextRound ? game.roundNumber + 1 : game.roundNumber;
  const stageIndex = startsNextRound ? 0 : game.stageIndex + 1;
  const nextStage = startStage(
    stageIndex,
    roundNumber,
    game.numberDeck,
    game.modifierDeck,
    game.seed,
    game.stage?.name ?? null,
  );

  return {
    ...game,
    seed: nextStage.seed,
    phase: "stage",
    roundNumber,
    stageIndex,
    stage: nextStage.stage,
    shopOffers: [],
    lastCast: null,
    log: [...game.log, ...stageIntro(nextStage.config, stageIndex, roundNumber)],
  };
}

// the live projection for the cast panel, or null when there is no ready cast
export function previewOf(game: Game): CastPreview | null {
  if (game.stage === null || game.stage.status !== "ready") {
    return null;
  }

  return previewCast(game.stage, game.element, MODIFIERS, { gold: game.gold });
}

// the store: holds the current game and tells listeners when it changes

let current: Game = createGame(Date.now());
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

// every change of the game is saved, so a run in progress survives a page reload
function update(next: Game): void {
  current = next;
  persistGame(next);
  notify();
}

// loads the saved run, if there is a valid one. Call it once, before the UI is mounted.
export function resumeSavedGame(): boolean {
  const saved = loadSavedGame();

  if (saved === null) {
    return false;
  }

  current = { ...saved, log: [...saved.log, "Run resumed from your saved game."] };
  notify();

  return true;
}

export function getGame(): Game {
  return current;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function pick(elementId: string): void {
  update(applyPick(current, elementId));
}

// a new seed from the clock, never the one the run already has
export function reroll(): void {
  const now = Date.now();

  update(applyReroll(current, now === current.startSeed ? now + 1 : now));
}

export function assignModifier(modifierIndex: number, slotIndex: number): void {
  update(applyAssignModifier(current, modifierIndex, slotIndex));
}

export function finalize(): void {
  update(applyFinalize(current));
}

export function buy(index: number): void {
  update(applyBuy(current, index));
}

export function nextStage(): void {
  update(applyNextStage(current));
}

export function restart(): void {
  update(createGame(Date.now()));
}
