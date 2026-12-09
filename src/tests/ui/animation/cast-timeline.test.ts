import { describe, expect, it } from "vitest";
import {
  DRAIN_MS,
  HOLD_MS,
  STEP_MAX_MS,
  STEP_MIN_MS,
  STEPS_TOTAL_MS,
  castDurationMs,
  castTimeline,
  drainDamage,
} from "../../../ui/animation/cast-timeline";
import type { TraceStep } from "../../../core/types";

const trace: TraceStep[] = [
  { source: "Amplify · slot 1", description: "6 → 12", total: 12 },
  { source: "Fire", description: "+25 damage", total: 37 },
];

describe("castTimeline", () => {
  it("makes one step frame per trace step, then the drain", () => {
    const frames = castTimeline(trace, 10, 37);

    expect(frames).toHaveLength(3);
    expect(frames[0]).toMatchObject({ kind: "step", source: "Amplify · slot 1", total: 12 });
    expect(frames[1]).toMatchObject({ kind: "step", source: "Fire", total: 37 });
    expect(frames[2]).toEqual({
      kind: "drain",
      from: 10,
      to: 37,
      durationMs: DRAIN_MS,
      holdMs: HOLD_MS,
    });
  });

  it("marks the slot steps with their slot and the element steps with none", () => {
    const frames = castTimeline(trace, 0, 37, 1);

    expect(frames[0]).toMatchObject({ kind: "step", slot: 0 });
    expect(frames[1]).toMatchObject({ kind: "step", slot: null });
    // without the number of slots no step is marked
    expect(castTimeline(trace, 0, 37)[0]).toMatchObject({ slot: null });
  });

  it("keeps a step between the minimum and maximum duration", () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ ...trace[0]!, total: index }));

    const few = castTimeline(trace.slice(0, 1), 0, 0);

    expect(few[0]).toMatchObject({ durationMs: STEP_MAX_MS });
    expect(castTimeline(many, 0, 0)[0]).toMatchObject({ durationMs: STEP_MIN_MS });
  });

  it("splits the step budget across a normal trace", () => {
    const frames = castTimeline(trace, 0, 37);
    const expected = Math.min(STEP_MAX_MS, Math.max(STEP_MIN_MS, STEPS_TOTAL_MS / trace.length));

    expect(frames[0]).toMatchObject({ durationMs: expected });
  });

  it("adds the hold to the whole duration", () => {
    const frames = castTimeline(trace, 0, 37);
    const stepTotal = frames
      .filter((frame) => frame.kind === "step")
      .reduce((sum, frame) => sum + frame.durationMs, 0);

    expect(castDurationMs(frames)).toBe(stepTotal + DRAIN_MS + HOLD_MS);
  });
});

describe("drainDamage", () => {
  const frame = { kind: "drain" as const, from: 10, to: 40, durationMs: DRAIN_MS, holdMs: HOLD_MS };

  it("starts at the old total and ends at the new one", () => {
    expect(drainDamage(frame, 0)).toBe(10);
    expect(drainDamage(frame, 1)).toBe(40);
  });

  it("eases out and clamps progress outside 0 to 1", () => {
    expect(drainDamage(frame, 0.5)).toBeGreaterThan(25);
    expect(drainDamage(frame, -1)).toBe(10);
    expect(drainDamage(frame, 2)).toBe(40);
  });
});
