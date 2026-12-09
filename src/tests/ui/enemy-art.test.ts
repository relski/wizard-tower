import { describe, expect, it } from "vitest";
import { MOB_POOL } from "../../data/stages/rounds";
import { BOSS_POOL } from "../../data/stages/rounds";
import { enemyArt } from "../../ui/enemy-art";

describe("enemyArt", () => {
  it("has a picture for every mob and boss", () => {
    for (const enemy of [...MOB_POOL, ...BOSS_POOL]) {
      expect(enemyArt(enemy.name)).toContain("<img");
    }
  });

  it("draws a generic face for an unknown name", () => {
    const art = enemyArt("Unknown Thing");

    expect(art).toContain("<svg");
    expect(art).toContain("<circle");
    expect(art).not.toContain("<img");
  });

  it("does not use the same picture twice", () => {
    const art = [...MOB_POOL, ...BOSS_POOL].map((enemy) => enemyArt(enemy.name));

    expect(new Set(art).size).toBe(MOB_POOL.length + BOSS_POOL.length);
  });
});
