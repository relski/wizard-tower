import { nextRandom } from "./rng";
import type {
  CastPreview,
  CastResult,
  ElementDefinition,
  ModifierAction,
  ModifierCondition,
  ModifierDefinition,
  ModifierLevel,
  SlotResult,
  StageRule,
  StageState,
  TraceStep,
} from "./types";

type ConditionContext = {
  slot: number,
  effectiveNumber: number,
  baseNumbers: readonly number[],
  previousBaseNumber: number | null,
  currentDamage: number,
  previousSlotDamage: number | null,
  castNumber: number,
  level: ModifierLevel,
  elementActive: boolean,
  armorPresent: boolean,
};

type ConditionResult = { fires: boolean, seed: number };

type CastMath = {
  slots: SlotResult[],
  trace: TraceStep[],
  score: number,
  slotTotal: number,
  elementTotal: number,
  seed: number,
  stacks: StageState["stacks"],
  chancePending: boolean,
};

function actionValue(action: ModifierAction, level: ModifierLevel): number {
  return action.values[level - 1];
}

function halfValue(number: number, rule: StageRule | null): number {
  return rule?.kind === "halfValueAbove" && number > rule.threshold
    ? Math.floor(number / 2)
    : number;
}

function countOf(numbers: readonly number[], value: number): number {
  return numbers.filter((number) => number === value).length;
}

function isElementActive(state: StageState, element: ElementDefinition | null): boolean {
  return element !== null && state.rule?.kind !== "silenceElement";
}

// Decides whether a modifier condition fires. Chance conditions roll the seeded RNG on a real
// cast; a preview leaves them out and reports that a chance effect is pending.
function evaluateCondition(
  condition: ModifierCondition,
  context: ConditionContext,
  seed: number,
  preview: boolean,
): ConditionResult & { chance: boolean } {
  const base = context.baseNumbers[context.slot] ?? 0;
  const previous = context.previousBaseNumber;
  const average =
    context.baseNumbers.length === 0
      ? 0
      : context.baseNumbers.reduce((sum, number) => sum + number, 0) / context.baseNumbers.length;

  switch (condition.kind) {
    case "always":
      return { fires: true, seed, chance: false };
    case "numberAtLeast":
      return { fires: context.effectiveNumber >= condition.value, seed, chance: false };
    case "numberAtMost":
      return { fires: context.effectiveNumber <= condition.value, seed, chance: false };
    case "numberEquals":
      return { fires: context.effectiveNumber === condition.value, seed, chance: false };
    case "numberParity":
      return {
        fires:
          condition.parity === "odd"
            ? context.effectiveNumber % 2 === 1
            : context.effectiveNumber % 2 === 0,
        seed,
        chance: false,
      };
    case "slot":
      return { fires: context.slot === condition.slot, seed, chance: false };
    case "slotAtLeast":
      return { fires: context.slot >= condition.slot, seed, chance: false };
    case "numberHigherThanPrevious":
      return { fires: previous !== null && base > previous, seed, chance: false };
    case "numberLowerThanPrevious":
      return { fires: previous !== null && base < previous, seed, chance: false };
    case "numberExactlyOneHigherThanPrevious":
      return { fires: previous !== null && base === previous + 1, seed, chance: false };
    case "mirrorMatch": {
      const mirrored = context.baseNumbers[4 - context.slot];
      return {
        fires: context.slot !== 2 && mirrored !== undefined && base === mirrored,
        seed,
        chance: false,
      };
    }
    case "damageHigherThanPrevious":
      return {
        fires:
          context.previousSlotDamage !== null &&
          context.currentDamage > context.previousSlotDamage,
        seed,
        chance: false,
      };
    case "anotherSlotSameNumber":
      return {
        fires: context.baseNumbers.some((number, slot) => slot !== context.slot && number === base),
        seed,
        chance: false,
      };
    case "noOtherSlotSameNumber":
      return {
        fires: !context.baseNumbers.some((number, slot) => slot !== context.slot && number === base),
        seed,
        chance: false,
      };
    case "highestNumber":
      return { fires: base === Math.max(...context.baseNumbers), seed, chance: false };
    case "lowestNumber":
      return { fires: base === Math.min(...context.baseNumbers), seed, chance: false };
    case "adjacentDiffersByOne": {
      const left = context.slot > 0 ? context.baseNumbers[context.slot - 1] : undefined;
      const right = context.baseNumbers[context.slot + 1];

      return {
        fires:
          (left !== undefined && Math.abs(base - left) === 1) ||
          (right !== undefined && Math.abs(base - right) === 1),
        seed,
        chance: false,
      };
    }
    case "appearsExactlyTwice":
      return { fires: countOf(context.baseNumbers, base) === 2, seed, chance: false };
    case "appearsAtLeast":
      return { fires: countOf(context.baseNumbers, base) >= condition.count, seed, chance: false };
    case "allNumbersDifferent":
      return {
        fires: new Set(context.baseNumbers).size === context.baseNumbers.length,
        seed,
        chance: false,
      };
    case "numberAboveAverage":
      return { fires: base > average, seed, chance: false };
    case "everyNthCast":
      return {
        fires: condition.n > 0 && context.castNumber % condition.n === 0,
        seed,
        chance: false,
      };
    case "firstCast":
      return { fires: context.castNumber === 1, seed, chance: false };
    case "chance": {
      if (preview) {
        return { fires: false, seed, chance: true };
      }

      const roll = nextRandom(seed);

      return {
        fires: roll.value < condition.pValues[context.level - 1],
        seed: roll.seed,
        chance: true,
      };
    }
    case "elementActive":
      return { fires: context.elementActive, seed, chance: false };
    case "armorPresent":
      return { fires: context.armorPresent, seed, chance: false };
  }
}

function resolveSlot(
  state: StageState,
  slot: number,
  definition: ModifierDefinition,
  instanceLevel: ModifierLevel,
  previousSlotDamage: number | null,
  elementActive: boolean,
  seed: number,
  preview: boolean,
): { slot: SlotResult, seed: number, armorReduction: number, chancePending: boolean } {
  const baseNumbers = state.numbers.map((card) => card.value);
  const baseNumber = baseNumbers[slot] ?? 0;
  const sealed = state.rule?.kind === "sealedSlot" && state.rule.slot === slot;
  let effectiveNumber = halfValue(baseNumber, state.rule);
  let seedNow = seed;
  let active = false;
  let chancePending = false;
  let armorReduction = 0;

  const context = (): ConditionContext => ({
    slot,
    effectiveNumber,
    baseNumbers,
    previousBaseNumber: slot > 0 ? (baseNumbers[slot - 1] ?? null) : null,
    currentDamage: effectiveNumber,
    previousSlotDamage,
    castNumber: state.castNumber,
    level: instanceLevel,
    elementActive,
    armorPresent: state.rule?.kind === "armor",
  });

  // Reforge-like effects change the paired number before every other check.
  if (!sealed) {
    for (const effect of definition.effects) {
      if (effect.action.kind !== "addNumber") {
        continue;
      }

      const condition = evaluateCondition(effect.condition, context(), seedNow, preview);
      seedNow = condition.seed;
      chancePending = chancePending || condition.chance;

      if (condition.fires) {
        effectiveNumber += actionValue(effect.action, instanceLevel);
        active = true;
      }
    }
  }

  let damage = effectiveNumber;
  let contextBefore = context();

  if (!sealed) {
    for (const effect of definition.effects) {
      if (effect.action.kind === "addNumber") {
        continue;
      }

      contextBefore = context();
      const condition = evaluateCondition(effect.condition, {
        ...contextBefore,
        currentDamage: damage,
      }, seedNow, preview);

      seedNow = condition.seed;
      chancePending = chancePending || condition.chance;

      if (!condition.fires) {
        continue;
      }

      active = true;

      switch (effect.action.kind) {
        case "addDamage":
          damage += actionValue(effect.action, instanceLevel);
          break;
        case "mulDamage":
          damage = Math.floor(damage * actionValue(effect.action, instanceLevel));
          break;
        case "reduceArmor":
          armorReduction += actionValue(effect.action, instanceLevel);
          break;
      }
    }
  }

  return {
    slot: {
      slot,
      number: effectiveNumber,
      modifierName: definition.name,
      level: instanceLevel,
      damage,
      active,
      sealed,
    },
    seed: seedNow,
    armorReduction,
    chancePending,
  };
}

function resolveCastMath(
  state: StageState,
  element: ElementDefinition | null,
  definitions: readonly ModifierDefinition[],
  preview: boolean,
): CastMath {
  if (state.numbers.length !== state.assignments.length) {
    throw new Error("Every number slot needs exactly one assigned modifier");
  }

  const baseNumbers = state.numbers.map((card) => card.value);
  const elementActive = isElementActive(state, element);
  const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]));
  const slots: SlotResult[] = [];
  const trace: TraceStep[] = [];
  let seed = state.seed;
  let chancePending = false;
  let armorReduction = 0;
  let slotTotal = 0;
  let previousSlotDamage: number | null = null;

  state.assignments.forEach((modifierIndex, slot) => {
    const instance = state.modifiers[modifierIndex];

    if (instance === undefined) {
      throw new Error(`Slot ${slot + 1} has no modifier`);
    }

    const definition = definitionsById.get(instance.cardId);

    if (definition === undefined) {
      throw new Error(`Unknown modifier definition "${instance.cardId}"`);
    }

    const result = resolveSlot(
      state,
      slot,
      definition,
      instance.level,
      previousSlotDamage,
      elementActive,
      seed,
      preview,
    );

    seed = result.seed;
    chancePending = chancePending || result.chancePending;
    armorReduction += result.armorReduction;
    previousSlotDamage = result.slot.damage;
    slots.push(result.slot);
    slotTotal += result.slot.damage;

    const description = result.slot.sealed
      ? "is sealed"
      : result.slot.active
        ? `${result.slot.number} → ${result.slot.damage}`
        : `${baseNumbers[slot]} (modifier inactive)`;

    trace.push({
      source: `${definition.name} · slot ${slot + 1}`,
      description,
      total: slotTotal,
    });
  });

  let total = slotTotal;
  const stacks = { ...state.stacks };

  if (element !== null) {
    if (!elementActive) {
      trace.push({ source: "Boss rule", description: "the element is silenced", total });
    } else {
      for (const effect of element.effects) {
        switch (effect.kind) {
          case "addDamage":
            total += effect.value;
            trace.push({
              source: element.name,
              description: `+${effect.value} damage`,
              total,
            });
            break;
          case "addDamagePerStack": {
            const count = stacks[effect.stack] ?? 0;
            const bonus = count * effect.value;

            if (bonus > 0) {
              total += bonus;
              trace.push({
                source: element.name,
                description: `+${bonus} damage (${count} ${effect.stack})`,
                total,
              });
            }
            break;
          }
          case "addStack": {
            const count = (stacks[effect.stack] ?? 0) + 1;
            stacks[effect.stack] = count;
            trace.push({
              source: element.name,
              description: `gains a ${effect.stack} stack (now ${count})`,
              total,
            });
            break;
          }
          case "mulTotalOnNthCast":
            if (effect.n > 0 && state.castNumber % effect.n === 0) {
              total = Math.floor(total * effect.factor);
              trace.push({
                source: element.name,
                description: `×${effect.factor} (cast ${state.castNumber})`,
                total,
              });
            }
            break;
          case "chanceMulTotal": {
            if (preview) {
              chancePending = true;
              break;
            }

            const roll = nextRandom(seed);

            seed = roll.seed;

            if (roll.value < effect.p) {
              total = Math.floor(total * effect.factor);
              trace.push({
                source: element.name,
                description: `×${effect.factor} (lucky roll)`,
                total,
              });
            }
            break;
          }
          case "addDamagePerLowNumber": {
            const count = baseNumbers.filter((number) => number <= effect.threshold).length;
            const bonus = count * effect.value;

            if (bonus > 0) {
              total += bonus;
              trace.push({
                source: element.name,
                description: `+${bonus} damage (${count} low numbers)`,
                total,
              });
            }
            break;
          }
          case "addDamageIfDistinctAtLeast": {
            const distinct = new Set(baseNumbers).size;

            if (distinct >= effect.count) {
              total += effect.value;
              trace.push({
                source: element.name,
                description: `+${effect.value} damage (${distinct} distinct numbers)`,
                total,
              });
            }
            break;
          }
        }
      }
    }
  }

  // the total after the element and before any boss rule, so a preview can say who added what
  const elementTotal = total;

  if (state.rule?.kind === "armor") {
    const reduction = Math.min(total, Math.max(0, state.rule.value - armorReduction));

    if (reduction > 0) {
      total -= reduction;
      trace.push({ source: "Boss rule", description: `armor takes ${reduction}`, total });
    }
  }

  if (state.rule?.kind === "halfFirstCast" && state.castNumber === 1) {
    total = Math.floor(total / 2);
    trace.push({ source: "Boss rule", description: "first cast is halved", total });
  }

  return { slots, trace, score: total, slotTotal, elementTotal, seed, stacks, chancePending };
}

// Resolves one cast. Only the stacks and the RNG seed change in nextState; the stage bookkeeping
// (damage, casts, discards) belongs to round.ts.
export function resolveCast(
  state: StageState,
  element: ElementDefinition | null,
  definitions: readonly ModifierDefinition[],
): CastResult {
  const math = resolveCastMath(state, element, definitions, false);

  return {
    score: math.score,
    trace: math.trace,
    slots: math.slots,
    nextState: { ...state, stacks: math.stacks, seed: math.seed },
  };
}

// The live projection: the same slot and element math, but chance effects are left out.
export function previewCast(
  state: StageState,
  element: ElementDefinition | null,
  definitions: readonly ModifierDefinition[],
): CastPreview {
  const math = resolveCastMath(state, element, definitions, true);

  return {
    slots: math.slots,
    total: math.score,
    slotTotal: math.slotTotal,
    elementBonus: math.elementTotal - math.slotTotal,
    ruleAdjustment: math.score - math.elementTotal,
    chancePending: math.chancePending,
  };
}
