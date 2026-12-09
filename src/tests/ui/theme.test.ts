import { afterEach, describe, expect, it, vi } from "vitest";
import { getTheme, setTheme, THEME_STORAGE_KEY } from "../../ui/theme";

afterEach(() => {
  vi.unstubAllGlobals();
  setTheme("embercast");
});

describe("color theme preference", () => {
  it("updates the active theme and persists the selection", () => {
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { setItem });

    setTheme("palette-20-arcane-power");

    expect(getTheme()).toBe("palette-20-arcane-power");
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, "palette-20-arcane-power");
  });

  it("keeps the active theme when storage is unavailable", () => {
    vi.stubGlobal("localStorage", undefined);

    setTheme("palette-01-enchanted-forest");

    expect(getTheme()).toBe("palette-01-enchanted-forest");
  });
});
