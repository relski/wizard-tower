import { nextRandom } from "./rng";
import type {
  CastOptions,
  CastPreview,
  CastResult,
  CountUnit,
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

// A modifier changes only the damage of its own slot. What it may read: its own number, the five
// base numbers of the hand, its position, and the stage and run facts below. It never reads or
// changes another slot's modifier or damage, so every slot is worked out on its own.
type ConditionContext = {
  stage: StageState,
  slot: number,
  effectiveNumber: number,
  baseNumbers: readonly number[],
  previousBaseNumber: number | null,
  level: ModifierLevel,
  gold: number,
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
  if (rule?.kind === "halfValueAbove" && number > rule.threshold) {
    return Math.floor(number / 2);
  }

  if (rule?.kind === "evenHalved" && number % 2 === 0) {
    return Math.floor(number / 2);
  }

  return number;
}

function countOf(numbers: readonly number[], value: number): number {
  return numbers.filter((number) => number === value).length;
}

// whether the numbers hold `length` consecutive values, in any order
function hasRun(numbers: readonly number[], length: number): boolean {
  const values = new Set(numbers);

  for (const value of values) {
    let run = 1;

    while (run < length && values.has(value + run)) {
      run += 1;
    }

    if (run >= length) {
      return true;
    }
  }

  return false;
}

function isElementActive(state: StageState, element: ElementDefinition | null): boolean {
  return element !== null && state.rule?.kind !== "silenceElement";
}

// the enemy's HP left, from the damage already dealt in this stage
function remainingHp(stage: StageState): number {
  return stage.targetHp - stage.totalDamage;
}

// how many units an "addDamagePer" action counts for this slot
function countUnit(unit: CountUnit, context: ConditionContext): number {
  const { stage, slot, baseNumbers } = context;

  switch (unit.kind) {
    case "handSpread":
      return Math.max(...baseNumbers) - Math.min(...baseNumbers);
    case "numbersAtLeast":
      return baseNumbers.filter((number) => number >= unit.value).length;
    case "differenceFromPrevious":
      return context.previousBaseNumber === null
        ? 0
        : Math.abs((baseNumbers[slot] ?? 0) - context.previousBaseNumber);
    case "slotPosition":
      return slot + 1;
    case "castsMade":
      return Math.max(0, stage.castNumber - 1);
    case "goldPer":
      return unit.size > 0 ? Math.floor(Math.max(0, context.gold) / unit.size) : 0;
    case "modifierDeckBelow":
      return Math.max(
        0,
        unit.size -
          (stage.modifierDrawPile.length + stage.modifierDiscardPile.length + stage.modifiers.length),
      );
    case "numberDeckBelow":
      return Math.max(
        0,
        unit.size -
          (stage.numberDrawPile.length + stage.numberDiscardPile.length + stage.numbers.length),
      );
  }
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
    case "numberEqualsSlotNumber":
      return { fires: context.effectiveNumber === context.slot + 1, seed, chance: false };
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
    case "sumWithPreviousEquals":
      return {
        fires: previous !== null && base + previous === condition.value,
        seed,
        chance: false,
      };
    case "mirrorMatch": {
      const mirrored = context.baseNumbers[4 - context.slot];
      return {
        fires: context.slot !== 2 && mirrored !== undefined && base === mirrored,
        seed,
        chance: false,
      };
    }
    case "adjacentSameNumber": {
      const left = context.baseNumbers[context.slot - 1];
      const right = context.baseNumbers[context.slot + 1];

      return { fires: left === base || right === base, seed, chance: false };
    }
    case "neighborhoodAverageAtLeast": {
      const group = [
        context.baseNumbers[context.slot - 1],
        base,
        context.baseNumbers[context.slot + 1],
      ].filter((number): number is number => number !== undefined);
      const sum = group.reduce((total, number) => total + number, 0);

      return { fires: sum >= condition.value * group.length, seed, chance: false };
    }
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
    case "allNumbersDifferent":
      return {
        fires: new Set(context.baseNumbers).size === context.baseNumbers.length,
        seed,
        chance: false,
      };
    case "handHasRun":
      return { fires: hasRun(context.baseNumbers, condition.length), seed, chance: false };
    case "numberAboveAverage":
      return { fires: base > average, seed, chance: false };
    case "everyNthCast":
      return {
        fires: condition.n > 0 && context.stage.castNumber % condition.n === 0,
        seed,
        chance: false,
      };
    case "enemyAtLeastHalfHp":
      return {
        fires: remainingHp(context.stage) * 2 >= context.stage.targetHp,
        seed,
        chance: false,
      };
    case "enemyBelowHalfHp":
      return {
        fires: remainingHp(context.stage) * 2 < context.stage.targetHp,
        seed,
        chance: false,
      };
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
  }
}

function resolveSlot(
  state: StageState,
  slot: number,
  definition: ModifierDefinition,
  instanceLevel: ModifierLevel,
  seed: number,
  preview: boolean,
  gold: number,
  disruptionSlot: number | null,
  chaosSlot: number | null,
): { slot: SlotResult, seed: number, chancePending: boolean } {
  const baseNumbers = state.numbers.map((card) => card.value);
  const baseNumber = baseNumbers[slot] ?? 0;
  const sealed =
    (state.rule?.kind === "sealedSlot" && state.rule.slot === slot) ||
    (state.rule?.kind === "disruption" && disruptionSlot === slot);
  let effectiveNumber = halfValue(baseNumber, state.rule);

  if (state.rule?.kind === "chaos" && chaosSlot === slot) {
    effectiveNumber = Math.max(0, effectiveNumber - state.rule.numberReduction);
  }
  let seedNow = seed;
  let active = false;
  let chancePending = false;
  let numberBonus = 0;

  const context = (): ConditionContext => ({
    stage: state,
    slot,
    effectiveNumber,
    baseNumbers,
    previousBaseNumber: slot > 0 ? (baseNumbers[slot - 1] ?? null) : null,
    level: instanceLevel,
    gold,
  });

  // Mimic-like effects change the slot's own number before every other check.
  if (!sealed) {
    for (const effect of definition.effects) {
      if (effect.action.kind !== "mimicHighest") {
        continue;
      }

      const condition = evaluateCondition(effect.condition, context(), seedNow, preview);
      seedNow = condition.seed;
      chancePending = chancePending || condition.chance;

      if (condition.fires) {
        effectiveNumber = halfValue(Math.max(...baseNumbers), state.rule);
        numberBonus += actionValue(effect.action, instanceLevel);
        active = true;
      }
    }
  }

  let damage = effectiveNumber + numberBonus;
  let multiplierApplied = 1;

  if (!sealed) {
    for (const effect of definition.effects) {
      if (effect.action.kind === "mimicHighest") {
        continue;
      }

      const condition = evaluateCondition(effect.condition, context(), seedNow, preview);

      seedNow = condition.seed;
      chancePending = chancePending || condition.chance;

      if (!condition.fires) {
        continue;
      }

      switch (effect.action.kind) {
        case "addDamage":
          damage += actionValue(effect.action, instanceLevel);
          active = true;
          break;
        case "mulDamage": {
          const requestedMultiplier = actionValue(effect.action, instanceLevel);

          if (state.rule?.kind === "ironWill") {
            const nextMultiplier = Math.min(
              state.rule.maxMultiplier,
              multiplierApplied * requestedMultiplier,
            );
            const relativeMultiplier =
              multiplierApplied === 0 ? 0 : nextMultiplier / multiplierApplied;
            damage = Math.floor(damage * relativeMultiplier);
            multiplierApplied = nextMultiplier;
          } else {
            damage = Math.floor(damage * requestedMultiplier);
          }

          active = true;
          break;
        }
        case "addDamagePer": {
          // a count of zero adds nothing, and the card shows as inactive
          const count = countUnit(effect.action.unit, context());

          if (count > 0) {
            damage += actionValue(effect.action, instanceLevel) * count;
            active = true;
          }
          break;
        }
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
      pending: preview && chancePending,
    },
    seed: seedNow,
    chancePending,
  };
}

function resolveCastMath(
  state: StageState,
  element: ElementDefinition | null,
  definitions: readonly ModifierDefinition[],
  preview: boolean,
  gold: number,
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
  let disruptionSlot: number | null = null;
  let chaosSlot: number | null = null;
  let chancePending = false;

  // These seeded selections are made before slot scoring so preview and finalization
  // choose the same slot. Only a real cast commits the advanced seed in nextState.
  if (state.numbers.length > 0 && state.rule?.kind === "disruption") {
    const roll = nextRandom(seed);
    seed = roll.seed;
    disruptionSlot = Math.floor(roll.value * state.numbers.length);
  } else if (state.numbers.length > 0 && state.rule?.kind === "chaos") {
    const roll = nextRandom(seed);
    seed = roll.seed;
    chaosSlot = Math.floor(roll.value * state.numbers.length);
  }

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
      seed,
      preview,
      gold,
      disruptionSlot,
      chaosSlot,
    );

    seed = result.seed;
    chancePending = chancePending || result.chancePending;

    // Ancient Ward blocks the slot's damage after the modifier resolves, so its
    // modifier condition still activates and can be counted by Blood Pact.
    if (state.rule?.kind === "ancientWard" && state.rule.slot === slot) {
      slots.push({ ...result.slot, damage: 0 });
    } else {
      slots.push(result.slot);
    }
  });

  // Shadow Veil blocks the highest-damage slot; findIndex makes the leftmost slot win ties.
  let shadowVeilSlot: number | null = null;
  if (state.rule?.kind === "shadowVeil" && slots.length > 0) {
    const highestDamage = Math.max(...slots.map((slot) => slot.damage));

    if (highestDamage > 0) {
      shadowVeilSlot = slots.findIndex((slot) => slot.damage === highestDamage);
      const blocked = slots[shadowVeilSlot];

      if (blocked !== undefined) {
        slots[shadowVeilSlot] = { ...blocked, damage: 0 };
      }
    }
  }

  // Unique numbers gain damage and repeated numbers lose damage, per slot.
  const punishmentRule = state.rule?.kind === "punishment" ? state.rule : null;
  if (punishmentRule !== null) {
    slots.forEach((slotResult, slot) => {
      const value = baseNumbers[slot] ?? 0;
      const repeated = countOf(baseNumbers, value) > 1;
      const adjustment = repeated
        ? -punishmentRule.repeatedPenalty
        : punishmentRule.uniqueBonus;

      slots[slot] = {
        ...slotResult,
        damage: Math.max(0, slotResult.damage + adjustment),
      };
    });
  }

  // Build the slot trace after all slot-level boss effects so its totals match the preview.
  let slotTotal = 0;
  slots.forEach((slotResult, slot) => {
    slotTotal += slotResult.damage;
    const value = baseNumbers[slot] ?? 0;
    const repeated = countOf(baseNumbers, value);
    const description = slotResult.sealed
      ? state.rule?.kind === "disruption" ? "is disrupted" : "is sealed"
      : state.rule?.kind === "ancientWard" && state.rule.slot === slot
        ? "Ancient Ward blocks damage; modifier still activates"
        : shadowVeilSlot === slot
          ? "Shadow Veil blocks the highest-damage slot"
          : punishmentRule !== null
            ? repeated > 1
              ? `repeated number −${punishmentRule.repeatedPenalty}`
              : `unique number +${punishmentRule.uniqueBonus}`
            : slotResult.active
              ? `${slotResult.number} → ${slotResult.damage}`
              : `${baseNumbers[slot]} (modifier inactive)`;

    trace.push({
      source: `${slotResult.modifierName} · slot ${slot + 1}`,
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
    const reduction = Math.min(total, Math.max(0, state.rule.value));

    if (reduction > 0) {
      total -= reduction;
      trace.push({ source: "Boss rule", description: `armor takes ${reduction}`, total });
    }
  }

  if (state.rule?.kind === "halfFirstCast" && state.castNumber === 1) {
    total = Math.floor(total / 2);
    trace.push({ source: "Boss rule", description: "first cast is halved", total });
  }

  const rule = state.rule;

  if (rule?.kind === "reflection") {
    const duplicates = baseNumbers.length - new Set(baseNumbers).size;
    const penalty = duplicates * rule.damagePerDuplicate;
    total = Math.max(0, total - penalty);

    if (penalty > 0) {
      trace.push({ source: "Boss rule", description: `reflection takes ${penalty}`, total });
    }
  }

  if (rule?.kind === "fortified") {
    const before = total;
    total = Math.max(0, Math.floor(total * (1 - rule.reductionPercent / 100)));
    trace.push({
      source: "Boss rule",
      description: `fortified reduces damage by ${before - total}`,
      total,
    });
  }

  if (rule?.kind === "enrage") {
    const resistance = Math.min(
      rule.maxResistancePercent,
      Math.max(0, state.castNumber - 1) * rule.increasePerCastPercent,
    );

    if (resistance > 0) {
      const before = total;
      total = Math.max(0, Math.floor(total * (1 - resistance / 100)));
      trace.push({
        source: "Boss rule",
        description: `enrage resists ${resistance}% (${before - total} damage)`,
        total,
      });
    }
  }

  if (rule?.kind === "lastStand") {
    const hpPercent = state.targetHp > 0
      ? ((state.targetHp - state.totalDamage) / state.targetHp) * 100
      : 0;

    if (hpPercent > rule.hpThresholdPercent) {
      const before = total;
      total = Math.max(0, Math.floor(total * (1 - rule.damageReductionPercent / 100)));
      trace.push({
        source: "Boss rule",
        description: `last stand reduces damage by ${before - total}`,
        total,
      });
    }
  }

  if (rule?.kind === "arcaneBarrier") {
    // Only the delta added by element effects is reduced; base slot damage is untouched.
    const elementBonus = Math.max(0, total - slotTotal);
    const reduction = Math.floor(elementBonus * rule.elementReductionPercent / 100);

    if (reduction > 0) {
      total -= reduction;
      trace.push({
        source: "Boss rule",
        description: `arcane barrier absorbs ${reduction} element damage`,
        total,
      });
    }
  }

  if (rule?.kind === "unstableMagic") {
    const isSurge = rule.bonusEvery > 0 && state.castNumber % rule.bonusEvery === 0;
    const multiplier = isSurge ? rule.bonusMultiplier : rule.penaltyMultiplier;

    total = Math.max(0, Math.floor(total * multiplier));
    trace.push({
      source: "Boss rule",
      description: isSurge
        ? `unstable magic surges ×${multiplier}`
        : `unstable magic weakens the cast ×${multiplier}`,
      total,
    });
  }

  return { slots, trace, score: total, slotTotal, elementTotal, seed, stacks, chancePending };
}

// Resolves one cast. Only the stacks and the RNG seed change in nextState; the stage bookkeeping
// (damage, casts, discards) belongs to round.ts. `options.gold` is the run's gold, for modifiers
// that count it.
export function resolveCast(
  state: StageState,
  element: ElementDefinition | null,
  definitions: readonly ModifierDefinition[],
  options: CastOptions = {},
): CastResult {
  const math = resolveCastMath(state, element, definitions, false, options.gold ?? 0);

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
  options: CastOptions = {},
): CastPreview {
  const math = resolveCastMath(state, element, definitions, true, options.gold ?? 0);

  return {
    slots: math.slots,
    total: math.score,
    slotTotal: math.slotTotal,
    elementBonus: math.elementTotal - math.slotTotal,
    ruleAdjustment: math.score - math.elementTotal,
    chancePending: math.chancePending,
  };
}
