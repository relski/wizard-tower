import type { ShopOffer } from "../core/run";
import { CAST_SIZE, MIN_DECK_SIZE, NUMBER_CARD_VALUES } from "../data/tuning";
import type {
  ModifierInstance,
  ModifierLevel,
  NumberCard,
  StageRule,
  StageState,
} from "../core/types";
import { ELEMENTS } from "../data/cards/elements";
import { MODIFIERS_BY_ID } from "../data/cards/modifiers";
import { STAGES_PER_ROUND } from "../data/stages/rounds";
import type { Game, Phase } from "./game";

// Saving a run: the Game is turned into plain JSON and back.
// Modifier instances are saved by instanceId, cardId and level; definitions are looked up in the
// data files on load. Pure functions only: localStorage lives in save-storage.ts.

// bump this when the saved format changes in a way old saves cannot be read
export const SAVE_VERSION = 3;

// the log grows with every cast, so only the newest lines are kept in a save
export const MAX_SAVED_LOG_LINES = 200;

export type SavedGame = {
  version: number,
  savedAt: number,   // milliseconds since 1970
  game: {
    phase: Phase,
    startSeed: number,
    seed: number,
    roundNumber: number,
    stageIndex: number,
    element: string | null,
    numberDeck: NumberCard[],
    modifierDeck: ModifierInstance[],
    nextInstanceNumber: number,
    gold: number,
    stage: StageState | null,
    shopOffers: ShopOffer[],
    log: string[],
  },
};

// only a run in progress is saved: choosing an element has nothing to keep,
// and a lost run is over
export function isSaveable(game: Game): boolean {
  return (
    (game.phase === "stage" || game.phase === "shop") &&
    game.stage !== null &&
    game.element !== null
  );
}

export function serializeGame(game: Game, savedAt: number): SavedGame {
  return {
    version: SAVE_VERSION,
    savedAt,
    game: {
      phase: game.phase,
      startSeed: game.startSeed,
      seed: game.seed,
      roundNumber: game.roundNumber,
      stageIndex: game.stageIndex,
      element: game.element?.id ?? null,
      numberDeck: game.numberDeck,
      modifierDeck: game.modifierDeck,
      nextInstanceNumber: game.nextInstanceNumber,
      gold: game.gold,
      stage: game.stage,
      shopOffers: game.shopOffers,
      log: game.log.slice(-MAX_SAVED_LOG_LINES),
    },
  };
}

// loading: saved data comes from outside the program (it can be old, edited or damaged),
// so everything is checked, and anything that does not fit gives null instead of a crash

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isArrayOf<T>(value: unknown, guard: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(guard);
}

const ELEMENT_IDS = new Set(ELEMENTS.map((card) => card.id));

function isNumberCard(value: unknown): value is NumberCard {
  return (
    isObject(value) &&
    value.kind === "number" &&
    isInteger(value.value) &&
    value.value >= 1 &&
    value.value <= 99
  );
}

function isModifierLevel(value: unknown): value is ModifierLevel {
  return value === 1 || value === 2 || value === 3;
}

function isModifierInstance(value: unknown): value is ModifierInstance {
  return (
    isObject(value) &&
    typeof value.instanceId === "string" &&
    value.instanceId.length > 0 &&
    typeof value.cardId === "string" &&
    MODIFIERS_BY_ID.has(value.cardId) &&
    isModifierLevel(value.level)
  );
}

function isModifierDeck(value: unknown): value is ModifierInstance[] {
  if (!Array.isArray(value) || !value.every(isModifierInstance)) {
    return false;
  }

  const ids = new Set(value.map((instance) => instance.instanceId));

  return ids.size === value.length;
}

function isStageRule(value: unknown): value is StageRule {
  if (!isObject(value)) {
    return false;
  }

  switch (value.kind) {
    case "halfValueAbove":
      return isInteger(value.threshold) && value.threshold >= 0;
    case "silenceElement":
    case "halfFirstCast":
      return true;
    case "armor":
      return isInteger(value.value) && value.value >= 0;
    case "regeneration":
      return isInteger(value.heal) && value.heal >= 0;
    case "sealedSlot":
      return isInteger(value.slot) && value.slot >= 0 && value.slot < CAST_SIZE;
    case "reflection":
      return isInteger(value.damagePerDuplicate) && value.damagePerDuplicate >= 0;
    case "fortified":
      return isFiniteNumber(value.reductionPercent) && value.reductionPercent >= 0 && value.reductionPercent <= 100;
    case "disruption":
    case "evenHalved":
    case "shadowVeil":
      return true;
    case "enrage":
      return (
        isFiniteNumber(value.increasePerCastPercent) &&
        value.increasePerCastPercent >= 0 &&
        value.increasePerCastPercent <= 100 &&
        isFiniteNumber(value.maxResistancePercent) &&
        value.maxResistancePercent >= 0 &&
        value.maxResistancePercent <= 100
      );
    case "ancientWard":
      return isInteger(value.slot) && value.slot >= 0 && value.slot < CAST_SIZE;
    case "chaos":
      return isInteger(value.numberReduction) && value.numberReduction >= 0;
    case "lastStand":
      return (
        isFiniteNumber(value.hpThresholdPercent) &&
        value.hpThresholdPercent >= 0 &&
        value.hpThresholdPercent <= 100 &&
        isFiniteNumber(value.damageReductionPercent) &&
        value.damageReductionPercent >= 0 &&
        value.damageReductionPercent <= 100
      );
    case "bloodPact":
      return isInteger(value.healPerActiveModifier) && value.healPerActiveModifier >= 0;
    case "arcaneBarrier":
      return (
        isFiniteNumber(value.elementReductionPercent) &&
        value.elementReductionPercent >= 0 &&
        value.elementReductionPercent <= 100
      );
    case "unstableMagic":
      return (
        isInteger(value.bonusEvery) &&
        value.bonusEvery >= 1 &&
        isFiniteNumber(value.bonusMultiplier) &&
        value.bonusMultiplier >= 0 &&
        isFiniteNumber(value.penaltyMultiplier) &&
        value.penaltyMultiplier >= 0
      );
    case "punishment":
      return (
        isInteger(value.uniqueBonus) &&
        value.uniqueBonus >= 0 &&
        isInteger(value.repeatedPenalty) &&
        value.repeatedPenalty >= 0
      );
    case "ironWill":
      return isFiniteNumber(value.maxMultiplier) && value.maxMultiplier >= 1;
    default:
      return false;
  }
}

function isStacks(value: unknown): value is StageState["stacks"] {
  return (
    isObject(value) &&
    Object.entries(value).every(
      ([name, count]) => name === "burn" && isInteger(count) && count >= 0,
    )
  );
}

function isAssignmentPermutation(value: unknown): value is number[] {
  if (
    !Array.isArray(value) ||
    value.length !== CAST_SIZE ||
    !value.every((index) => isInteger(index) && index >= 0 && index < CAST_SIZE)
  ) {
    return false;
  }

  return new Set(value).size === CAST_SIZE;
}

function isStageState(value: unknown): value is StageState {
  if (
    !isObject(value) ||
    typeof value.name !== "string" ||
    (value.rule !== null && !isStageRule(value.rule)) ||
    !isInteger(value.targetHp) ||
    value.targetHp < 0 ||
    !isInteger(value.castsRemaining) ||
    value.castsRemaining < 0 ||
    !isInteger(value.castNumber) ||
    value.castNumber < 1 ||
    !isInteger(value.totalDamage) ||
    value.totalDamage < 0 ||
    !isArrayOf(value.numberDrawPile, isNumberCard) ||
    !isArrayOf(value.numberDiscardPile, isNumberCard) ||
    !isArrayOf(value.modifierDrawPile, isModifierInstance) ||
    !isArrayOf(value.modifierDiscardPile, isModifierInstance) ||
    !isStacks(value.stacks) ||
    (value.status !== "ready" && value.status !== "cleared" && value.status !== "failed") ||
    !isFiniteNumber(value.seed)
  ) {
    return false;
  }

  if (value.status === "ready") {
    return (
      value.castsRemaining > 0 &&
      isArrayOf(value.numbers, isNumberCard) &&
      value.numbers.length === CAST_SIZE &&
      isArrayOf(value.modifiers, isModifierInstance) &&
      value.modifiers.length === CAST_SIZE &&
      isAssignmentPermutation(value.assignments)
    );
  }

  return (
    Array.isArray(value.numbers) &&
    value.numbers.length === 0 &&
    Array.isArray(value.modifiers) &&
    value.modifiers.length === 0 &&
    Array.isArray(value.assignments) &&
    value.assignments.length === 0
  );
}

function isSavedPhase(value: unknown): value is "stage" | "shop" {
  return value === "stage" || value === "shop";
}

function isShopOffer(value: unknown): value is ShopOffer {
  if (!isObject(value) || !isInteger(value.price) || value.price < 0) {
    return false;
  }

  switch (value.kind) {
    case "addModifier":
      return typeof value.cardId === "string" && MODIFIERS_BY_ID.has(value.cardId);
    case "upgradeModifier":
    case "removeModifier":
      return typeof value.instanceId === "string" && value.instanceId.length > 0;
    case "addNumber":
      return isInteger(value.value) && (NUMBER_CARD_VALUES as readonly number[]).includes(value.value);
    case "removeLowestNumber":
      return true;
    default:
      return false;
  }
}

function highestInstanceNumber(deck: readonly ModifierInstance[]): number {
  return deck.reduce((highest, instance) => {
    const match = /^m(\d+)$/.exec(instance.instanceId);
    const number = match === null ? 0 : Number(match[1]);

    return Math.max(highest, number);
  }, 0);
}

// turns saved data back into a Game, or returns null when it cannot be trusted
export function deserializeGame(raw: unknown): Game | null {
  if (!isObject(raw) || raw.version !== SAVE_VERSION || !isObject(raw.game)) {
    return null;
  }

  const saved = raw.game;
  const phase = saved.phase;

  if (!isSavedPhase(phase)) {
    return null;
  }

  if (typeof saved.element !== "string" || !ELEMENT_IDS.has(saved.element)) {
    return null;
  }

  const element = ELEMENTS.find((card) => card.id === saved.element) ?? null;

  if (
    element === null ||
    !isFiniteNumber(saved.startSeed) ||
    !isFiniteNumber(saved.seed) ||
    !isInteger(saved.roundNumber) ||
    saved.roundNumber < 1 ||
    !isInteger(saved.stageIndex) ||
    saved.stageIndex < 0 ||
    saved.stageIndex >= STAGES_PER_ROUND ||
    !isInteger(saved.gold) ||
    saved.gold < 0 ||
    !isArrayOf(saved.numberDeck, isNumberCard) ||
    saved.numberDeck.length < MIN_DECK_SIZE ||
    !isModifierDeck(saved.modifierDeck) ||
    saved.modifierDeck.length < MIN_DECK_SIZE ||
    !isInteger(saved.nextInstanceNumber) ||
    saved.nextInstanceNumber < 1 ||
    saved.nextInstanceNumber <= highestInstanceNumber(saved.modifierDeck) ||
    !isStageState(saved.stage) ||
    !isArrayOf(saved.shopOffers, isShopOffer) ||
    !isArrayOf(saved.log, (line): line is string => typeof line === "string")
  ) {
    return null;
  }

  const stage = saved.stage;
  const stageIsOver = stage.status === "cleared" || stage.status === "failed";

  // the stage matches the screen: a cleared stage waits at the shop
  if (phase === "stage" ? stageIsOver : stage.status !== "cleared") {
    return null;
  }

  // upgrade and removal offers must name an instance the run owns
  const instanceIds = new Set(saved.modifierDeck.map((instance) => instance.instanceId));

  for (const offer of saved.shopOffers) {
    if (
      (offer.kind === "upgradeModifier" || offer.kind === "removeModifier") &&
      !instanceIds.has(offer.instanceId)
    ) {
      return null;
    }
  }

  return {
    phase,
    startSeed: saved.startSeed,
    seed: saved.seed,
    roundNumber: saved.roundNumber,
    stageIndex: saved.stageIndex,
    element,
    numberDeck: saved.numberDeck,
    modifierDeck: saved.modifierDeck,
    nextInstanceNumber: saved.nextInstanceNumber,
    gold: saved.gold,
    stage,
    shopOffers: saved.shopOffers,
    lastCast: null,
    log: saved.log,
  };
}
