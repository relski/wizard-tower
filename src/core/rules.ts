import type { StageRule } from "./types";

function ordinal(value: number): string {
  const lastTwo = value % 100;

  if (lastTwo >= 11 && lastTwo <= 13) {
    return `${value}th`;
  }

  switch (value % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
}

// one line of text for the UI
export function describeRule(rule: StageRule): string {
  switch (rule.kind) {
    case "halfValueAbove":
      return `Number cards above ${rule.threshold} count as half value`;
    case "silenceElement":
      return "Your element's effects do not trigger";
    case "armor":
      return `Every cast loses ${rule.value} damage`;
    case "regeneration":
      return `Heals ${rule.heal} HP after every cast`;
    case "halfFirstCast":
      return "The first cast deals half damage";
    case "sealedSlot":
      return `The modifier in slot ${rule.slot + 1} does nothing`;
    case "reflection":
      return `Loses ${rule.damagePerDuplicate} damage for each duplicate number after its first copy`;
    case "fortified":
      return `Reduces all cast damage by ${rule.reductionPercent}%`;
    case "disruption":
      return "Disables one random modifier slot on every cast";
    case "enrage":
      return `Gains ${rule.increasePerCastPercent}% damage resistance after each cast (up to ${rule.maxResistancePercent}%)`;
    case "evenHalved":
      return "Even number cards count as half value";
    case "shadowVeil":
      return "The highest-damage slot in each cast deals no damage (leftmost slot wins ties)";
    case "ancientWard":
      return `Slot ${rule.slot + 1} deals no damage, but its modifier can still activate`;
    case "chaos":
      return `Reduces one random number by ${rule.numberReduction} on every cast`;
    case "lastStand":
      return `Takes ${rule.damageReductionPercent}% less damage while above ${rule.hpThresholdPercent}% HP`;
    case "bloodPact":
      return `Heals ${rule.healPerActiveModifier} HP for each modifier that activates after a cast`;
    case "arcaneBarrier":
      return `Reduces element bonuses by ${rule.elementReductionPercent}%`;
    case "unstableMagic":
      return `Every ${ordinal(rule.bonusEvery)} cast deals ×${rule.bonusMultiplier} damage; other casts deal ${Math.round((1 - rule.penaltyMultiplier) * 100)}% less`;
    case "punishment":
      return rule.uniqueBonus === 0
        ? `Repeated numbers lose ${rule.repeatedPenalty} damage`
        : `Unique numbers gain +${rule.uniqueBonus} damage; repeated numbers lose ${rule.repeatedPenalty}`;
    case "ironWill":
      return `Modifier damage multipliers are capped at ×${rule.maxMultiplier} per slot`;
  }
}
