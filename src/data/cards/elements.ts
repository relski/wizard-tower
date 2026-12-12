import type { ElementDefinition } from "../../core/types";

export const fire: ElementDefinition = {
  id: "fire",
  name: "Fire",
  type: "element",
  description: "+25 cast damage, +16 per burn stack, then gain a burn stack",
  effects: [
    { kind: "addDamage", value: 25 },
    { kind: "addDamagePerStack", stack: "burn", value: 16 },
    { kind: "addStack", stack: "burn" },
  ],
};

export const ice: ElementDefinition = {
  id: "ice",
  name: "Ice",
  type: "element",
  description: "+15 cast damage, and every 2nd cast is frozen for ×2.5",
  effects: [
    { kind: "addDamage", value: 15 },
    { kind: "mulTotalOnNthCast", n: 2, factor: 2.5 },
  ],
};

export const lightning: ElementDefinition = {
  id: "lightning",
  name: "Lightning",
  type: "element",
  description: "+24 cast damage, 30% chance of ×2, +15 if the hand has at least 3 distinct numbers",
  effects: [
    { kind: "addDamage", value: 24 },
    { kind: "chanceMulTotal", p: 0.3, factor: 2 },
    { kind: "addDamageIfDistinctAtLeast", count: 3, value: 15 },
  ],
};

export const earth: ElementDefinition = {
  id: "earth",
  name: "Earth",
  type: "element",
  description: "+20 cast damage, +20 for each number of 1, 2 or 3 in the hand",
  effects: [
    { kind: "addDamage", value: 20 },
    { kind: "addDamagePerLowNumber", threshold: 3, value: 20 },
  ],
};

export const ELEMENTS: readonly ElementDefinition[] = [fire, ice, lightning, earth];
