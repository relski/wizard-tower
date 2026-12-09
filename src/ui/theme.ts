export const THEMES = [
  { id: "embercast", label: "Embercast" },
  { id: "rustic-mystic", label: "Rustic Mystic" },
  { id: "astral-cobalt", label: "Astral Cobalt" },
  { id: "verdant-alchemist", label: "Verdant Alchemist" },
  { id: "palette-01-enchanted-forest", label: "Enchanted Forest" },
  { id: "palette-02-moonlit-night", label: "Moonlit Night" },
  { id: "palette-03-mystic-autumn", label: "Mystic Autumn" },
  { id: "palette-04-ice-queen", label: "Ice Queen" },
  { id: "palette-05-dragons-flame", label: "Dragons Flame" },
  { id: "palette-06-celestial-dream", label: "Celestial Dream" },
  { id: "palette-07-golden-kingdom", label: "Golden Kingdom" },
  { id: "palette-08-oceans-whisper", label: "Oceans Whisper" },
  { id: "palette-09-forgotten-ruins", label: "Forgotten Ruins" },
  { id: "palette-10-fairy-blossom", label: "Fairy Blossom" },
  { id: "palette-11-dark-fantasy", label: "Dark Fantasy" },
  { id: "palette-12-sunset-kingdom", label: "Sunset Kingdom" },
  { id: "palette-13-ethereal-magic", label: "Ethereal Magic" },
  { id: "palette-14-witchs-cottage", label: "Witchs Cottage" },
  { id: "palette-15-starlit-sky", label: "Starlit Sky" },
  { id: "palette-16-rose-princess", label: "Rose Princess" },
  { id: "palette-17-shadow-and-light", label: "Shadow and Light" },
  { id: "palette-18-crystal-cavern", label: "Crystal Cavern" },
  { id: "palette-19-spirit-of-nature", label: "Spirit of Nature" },
  { id: "palette-20-arcane-power", label: "Arcane Power" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const THEME_STORAGE_KEY = "wizard-tower:theme";

const DEFAULT_THEME: ThemeId = "embercast";

const LEGACY_THEMES: Record<string, ThemeId> = {
  classic: "embercast",
  arcane: "palette-20-arcane-power",
  forest: "palette-01-enchanted-forest",
  ocean: "palette-08-oceans-whisper",
  ember: "palette-05-dragons-flame",
};

export function isTheme(value: string): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

function readTheme(): ThemeId {
  try {
    const stored = typeof localStorage === "undefined" ? null : localStorage.getItem(THEME_STORAGE_KEY);

    if (stored === null) {
      return DEFAULT_THEME;
    }

    return isTheme(stored) ? stored : (LEGACY_THEMES[stored] ?? DEFAULT_THEME);
  } catch {
    return DEFAULT_THEME;
  }
}

let selectedTheme = readTheme();

export function getTheme(): ThemeId {
  return selectedTheme;
}

export function setTheme(theme: ThemeId): void {
  selectedTheme = theme;

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The selection still applies for this session when storage is unavailable.
  }
}
