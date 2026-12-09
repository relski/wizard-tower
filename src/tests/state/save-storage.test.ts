import { describe, expect, it } from "vitest";
import { applyPick, createGame } from "../../state/game";
import { SAVE_KEY, loadSavedGame, persistGame } from "../../state/save-storage";
import type { SaveStorage } from "../../state/save-storage";

function memoryStorage(): SaveStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();

  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

describe("save storage", () => {
  it("saves a run in progress under the Wizard Tower key", () => {
    const storage = memoryStorage();

    persistGame(applyPick(createGame(5), "earth"), storage, 123);

    expect(SAVE_KEY).toBe("wizard-tower:save");
    expect(storage.items.has(SAVE_KEY)).toBe(true);
  });

  it("loads back the same run", () => {
    const storage = memoryStorage();
    const game = applyPick(createGame(5), "earth");

    persistGame(game, storage, 123);

    expect(loadSavedGame(storage)).toEqual(game);
  });

  it("deletes the save before the element is chosen and after a loss", () => {
    const storage = memoryStorage();

    persistGame(applyPick(createGame(5), "earth"), storage, 123);
    persistGame(createGame(6), storage, 124);

    expect(storage.items.size).toBe(0);

    persistGame(applyPick(createGame(5), "earth"), storage, 125);
    persistGame({ ...applyPick(createGame(5), "earth"), phase: "lost" }, storage, 126);

    expect(storage.items.size).toBe(0);
  });

  it("returns null for empty, damaged or missing storage", () => {
    const storage = memoryStorage();

    storage.setItem(SAVE_KEY, "{not json");

    expect(loadSavedGame(storage)).toBe(null);
    expect(loadSavedGame(null)).toBe(null);
    expect(loadSavedGame(memoryStorage())).toBe(null);
  });
});
