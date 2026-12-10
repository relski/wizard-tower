import type { TabName } from "./components/tab-section";
import type { ShopTab } from "./screens/shop-screen";

// what the enemy picture shows over itself while a cast plays
export type CastView = {
  total: number, // the big number: the running damage total
  text: string, // what just changed it, for example "Fire: +25 damage"
  hit: boolean, // the enemy has been hit: shake it
  lit: number, // how many columns of the hand glow so far (the first ones, left to right)
  lighting: number | null, // the column that has just started to glow, or null
  fade: boolean, // the damage is totaled: all the glowing columns fade out together
};

// UI-only state: what the screens need besides the Game. None of it is saved.
export type UiState = {
  cast: CastView | null, // set while a cast animation plays
  menuOpen: boolean, // the player panel's menu
  activeTab: TabName, // the selected tab of the stage screen
  shopTab: ShopTab, // the selected tab of the shop
  pickElement: string | null, // the element selected on the pick screen (null = the first one)
  startingDecksOpen: boolean, // the starting decks popup, shown over the first stage of a run
  rerollsLeft: number, // start-screen Re-rolls left before the first cast (see REROLL_LIMIT)
  selectedModifier: number | null, // the modifier card picked for the next slot tap
  deal: boolean, // a new hand was just dealt: its cards animate into place, numbers first
};

// While a cast animation is on screen, the cast panel and Finalize are off.
export function isLocked(ui: UiState): boolean {
  return ui.cast !== null;
}
