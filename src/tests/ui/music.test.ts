import { describe, expect, it } from "vitest";
import { BOSS_STAGE_INDEX } from "../../data/stages/rounds";
import type { Game } from "../../state/game";
import { createGame } from "../../state/game";
import {
  DEFAULT_MUSIC_VOLUME,
  getMusicVolume,
  musicTrackFor,
  setMusicVolume,
} from "../../ui/audio/music";

function at(phase: Game["phase"], stageIndex = 0): Game {
  return { ...createGame(1), phase, stageIndex };
}

describe("background music", () => {
  it("plays the title loop before the run and after a loss", () => {
    expect(musicTrackFor(at("pick"))).toBe("title");
    expect(musicTrackFor(at("lost"))).toBe("title");
  });

  it("plays the shop loop in the shop", () => {
    expect(musicTrackFor(at("shop"))).toBe("shop");
  });

  it("plays the boss loop on the boss stage and the stage loop on the mobs", () => {
    expect(musicTrackFor(at("stage", BOSS_STAGE_INDEX))).toBe("boss");
    expect(musicTrackFor(at("stage", 0))).toBe("stage");
    expect(musicTrackFor(at("stage", BOSS_STAGE_INDEX - 1))).toBe("stage");
  });

  it("keeps the music volume between 0 and 1", () => {
    setMusicVolume(0.75);
    expect(getMusicVolume()).toBe(0.75);

    setMusicVolume(2);
    expect(getMusicVolume()).toBe(1);

    setMusicVolume(-1);
    expect(getMusicVolume()).toBe(0);

    setMusicVolume(DEFAULT_MUSIC_VOLUME);
    expect(getMusicVolume()).toBe(DEFAULT_MUSIC_VOLUME);
  });
});
