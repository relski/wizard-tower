import type { StageRule } from "./types";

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
  }
}
