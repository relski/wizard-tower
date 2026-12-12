# Architecture

Code conventions and structure for the Wizard Tower prototype. For the game design itself, see [overview.md](./overview.md).

## Folder structure

Everything below exists in the repository.

```
wizard-tower/
├─ AGENTS.md
├─ TODO.md
├─ docs/                      overview.md, architecture.md
├─ public/                    static files copied as-is
│  ├─ favicon.svg             the tab icon
│  ├─ apple-touch-icon.png    the iPhone home-screen icon
│  └─ audio/                  title.m4a, stage.m4a, boss.m4a, shop.m4a (the music loops)
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts             base "./", so the build works from a subfolder
├─ .github/workflows/deploy.yml   tests, builds and deploys to GitHub Pages on every push to main
├─ scripts/balance/           the balance simulator, outside src and not part of the build
│  ├─ bot.ts                  a bot that plays whole runs and pairs cards
│  └─ run.ts                  the command line (seed, sample, mobs, all)
├─ scripts/audio/
│  └─ generate.mjs            writes the background-music loops in public/audio (macOS afconvert)
└─ src/
   ├─ main.ts                 entry point, resumes a saved run and mounts the app
   ├─ style.css               base styles shared by the screens
   ├─ assets/art/             enemy images (png), one for each of the twenty enemies
   ├─ core/                   pure TypeScript, no DOM, fully testable
   │  ├─ types.ts             NumberCard, ModifierDefinition, ModifierInstance, ElementDefinition,
   │  │                       SlotResult, StageRule, StageState, CastResult, ShopOffer
   │  ├─ deck.ts              independent deck cycling: reshuffle if needed, deal five of each
   │  ├─ scoring.ts           resolveCast and previewCast: per-slot damage, elements, boss rules
   │  ├─ round.ts             stage state machine: createStage, assignModifier, finalizeCast
   │  ├─ rules.ts             describeRule for the boss rules
   │  ├─ run.ts               shop offers, number-deck changes, modifier add/upgrade/remove
   │  └─ rng.ts               seeded random generator: nextRandom, randomInteger, shuffle, pickRandom
   ├─ data/                   content as plain data, no logic
   │  ├─ cards/
   │  │  ├─ elements.ts       fire, ice, lightning, earth, and the ELEMENTS list
   │  │  └─ modifiers.ts      the 42 modifier definitions and the MODIFIERS list
   │  ├─ number-deck.ts       createStartingNumberDeck (two each of 1 to 7)
   │  ├─ modifier-deck.ts     createStartingModifierDeck (ten random level-1 definitions from the pool)
   │  ├─ stages/
   │  │  ├─ enemies.ts        the twelve mobs
   │  │  ├─ bosses.ts         the eight bosses and the BOSS_RULES pool (nineteen rules)
   │  │  └─ rounds.ts         MOB_POOL, BOSS_POOL, MOBS_PER_ROUND, STAGES_PER_ROUND, BOSS_STAGE_INDEX
   │  └─ tuning.ts            cast size, deck minimum, prices, gold, upgrade prices
   ├─ state/
   │  ├─ game.ts              the Game state, pure apply* functions, and the store that wraps them
   │  ├─ save.ts              SavedGame version 3: serializeGame, deserializeGame, isSaveable
   │  └─ save-storage.ts      persistGame and loadSavedGame, the only code that touches localStorage
   ├─ ui/
   │  ├─ app.ts               mounts the app, keeps UI-only state and cast playback, handles clicks
   │  ├─ drag.ts              pointer-event drag-and-drop for modifier cards (the same swap as two taps)
   │  ├─ html.ts              escapeHtml (safe in text and in quoted attributes)
   │  ├─ icons.ts             inline SVG icons, and modifierIcon (an icon chosen from a modifier's first effect)
   │  ├─ roman.ts             toRoman, the Roman numerals on the number cards
   │  ├─ enemy-art.ts         imported enemy illustrations, looked up by stage name, with a fallback
   │  ├─ ui-state.ts          UiState: menu, tabs, selected modifier, cast animation, pick state
   │  ├─ theme.ts             named color palettes and the persisted theme preference
   │  ├─ screens/
   │  │  ├─ screen-shell.ts   the frame of the pick and shop screens
   │  │  ├─ pick-screen.ts    the four elements and the Choose button
   │  │  ├─ shop-screen.ts    Buy and Decks tabs, tower progression and Next stage
   │  │  └─ stage-screen.ts   player panel, tab section, cast panel and Finalize
   │  ├─ components/
   │  │  ├─ player-panel.ts   top bar: the element's icon, the game's title, menu
   │  │  ├─ tab-section.ts    three flat tabs with an icon and a word (log, enemy, decks)
   │  │  ├─ enemy-panel.ts    one card: picture behind the name and round/stage, HP bar, rule and HP numbers
   │  │  ├─ deck-panel.ts     owned number and modifier decks, with levels and effects
   │  │  ├─ lost-panel.ts     where the run ended
   │  │  ├─ start-popup.ts    the starting decks popup (element, decks, seed, Start, Re-roll)
   │  │  ├─ cast-panel.ts     number cards, modifier cards, projected cast with the action buttons
   │  │  ├─ action-bar.ts     Finalize Cast, or New game
   │  │  └─ log-panel.ts      the newest 30 log lines
   │  ├─ animation/
   │  │  ├─ cast-timeline.ts  castTimeline: a trace as frames with durations (pure), plus drainDamage
   │  │  ├─ cast-playback.ts  playCast: runs the frames with timers and requestAnimationFrame
   │  │  └─ deal.ts           handKey: marks a new hand so the deal animation plays once
   │  ├─ audio/
   │  │  ├─ sound.ts          Web Audio sound effects, the mute switch
   │  │  └─ music.ts          background loops: the shared music player, its switch and volume
   │  └─ styles/
   │     ├─ tokens.css        colors, type scale, spacing, radius, shadow, motion, tap size, safe areas
   │     ├─ stage-layout.css  the fixed-height layout of the stage screen
   │     └─ components.css    component styles: icons, panels, cast panel, shop, cast animation
   └─ tests/                  Vitest tests separated from app source, grouped by source area
      ├─ core/                core logic tests and shared test-helpers.ts
      ├─ data/                deck and card-definition tests
      ├─ state/               game and save tests
      └─ ui/                  screen, animation and enemy-art tests
```

The tree should be updated when the structure changes.

## Ground rules

1. **Dependencies point one way:** `ui → state → core`. Nothing in `core` imports from `ui` or `state`, and nothing in `core` touches the DOM. `core` reads its tuning numbers from `data/tuning.ts`, and files in `data/` import only types from `core`.
2. **Cards are data, not code.** A modifier effect is a declarative condition, action and level-value triple that the engine interprets. Adding a modifier means adding a definition in `data/cards/modifiers.ts`, not changing the engine.
3. **Two decks, two card types.** Number cards are `NumberCard` and live only in the number deck. Modifiers are `ModifierDefinition` (the shared definition) and `ModifierInstance` (one owned copy with a level). Never mix number cards into a modifier deck or the reverse.
4. **The scoring engine returns a trace.** `resolveCast` returns the score, the per-slot results and a step-by-step trace. `previewCast` returns the same slot results but does not roll chance effects. The UI animates the trace and never computes scores itself.
5. **Slot scoring is independent per slot.** Each slot starts from its number, applies its one modifier (Mimic's number rewrite first, then a flat addition, a per-count addition or a multiplier), and floors after multiplying. A modifier changes only the damage of its own slot: it may read the hand, its neighbors' numbers, its position and the stage or run facts passed in with the cast, but never another slot's modifier or damage, the cast total or the armor. The five slot results are summed once. The element then applies once to the combined total, and the boss rule applies after the element. Modifiers never reorder numbers.
6. **Assignment is a permutation.** The five numbers keep the order they were drawn. The five modifiers are assigned one per slot, and `assignments` is always a permutation of 0–4. `assignModifier` swaps two assignments; `finalizeCast` rejects anything else.
7. **Tuning numbers live in `data/`.** HP, cast limits, prices, deck sizes, upgrade prices and modifier/element level values can be rebalanced without touching engine code.
8. **All randomness goes through `rng.ts` with a seed.** That covers shuffling both decks, random starting modifiers and enemies, the boss rule, shop offers, and chance modifiers. The RNG state is stored in `StageState.seed` and `Game.seed`, so everything is reproducible. The only clock seed is the one the store uses when it starts a new game.
9. **Core functions do not mutate their inputs.** They take the current state and return the next state.
10. **Stage bookkeeping has one owner.** Only `finalizeCast` in `round.ts` changes `castNumber` and `castsRemaining`, moves the hands to the discard piles, deals the next hand, and sets the stage status. Regeneration is applied there too.
11. **Deck cycling is independent.** A reshuffle of the number deck never touches the modifier deck's piles. `deck.ts` deals five from each and reshuffles only the deck that is short.
12. **The five-card minimum is enforced everywhere.** The shop will not offer a removal that takes a deck below `MIN_DECK_SIZE`, and `deserializeGame` rejects a save whose owned decks are too small.

## Core types

These are the types in `core/types.ts` (`type` everywhere, commas in object types).

```ts
export type StackName = "burn";
export type ModifierLevel = 1 | 2 | 3;

export type NumberCard = { kind: "number", value: number };

export type ModifierInstance = {
  instanceId: string,
  cardId: string,
  level: ModifierLevel,
};

export type ModifierCondition =
  | { kind: "always" }
  | { kind: "numberAtLeast", value: number }
  | { kind: "numberAtMost", value: number }
  | { kind: "numberEquals", value: number }
  | { kind: "numberParity", parity: "odd" | "even" }
  | { kind: "numberEqualsSlotNumber" }
  | { kind: "slot", slot: number }
  | { kind: "slotAtLeast", slot: number }
  | { kind: "numberHigherThanPrevious" }
  | { kind: "numberLowerThanPrevious" }
  | { kind: "numberExactlyOneHigherThanPrevious" }
  | { kind: "sumWithPreviousEquals", value: number }
  | { kind: "mirrorMatch" }
  | { kind: "adjacentSameNumber" }
  | { kind: "neighborhoodAverageAtLeast", value: number }
  | { kind: "anotherSlotSameNumber" }
  | { kind: "noOtherSlotSameNumber" }
  | { kind: "highestNumber" }
  | { kind: "lowestNumber" }
  | { kind: "adjacentDiffersByOne" }
  | { kind: "appearsExactlyTwice" }
  | { kind: "allNumbersDifferent" }
  | { kind: "handHasRun", length: number }
  | { kind: "numberAboveAverage" }
  | { kind: "everyNthCast", n: number }
  | { kind: "enemyAtLeastHalfHp" }
  | { kind: "enemyBelowHalfHp" }
  | { kind: "chance", pValues: readonly [number, number, number] };

export type CountUnit =
  | { kind: "handSpread" }
  | { kind: "numbersAtLeast", value: number }
  | { kind: "differenceFromPrevious" }
  | { kind: "slotPosition" }
  | { kind: "castsMade" }
  | { kind: "goldPer", size: number }
  | { kind: "modifierDeckBelow", size: number }
  | { kind: "numberDeckBelow", size: number };

export type ModifierAction =
  | { kind: "addDamage", values: readonly [number, number, number] }
  | { kind: "mulDamage", values: readonly [number, number, number] }
  | { kind: "addDamagePer", unit: CountUnit, values: readonly [number, number, number] }
  | { kind: "mimicHighest", values: readonly [number, number, number] };

export type ModifierEffect = {
  condition: ModifierCondition,
  action: ModifierAction,
  text: string,   // "{v}" becomes the active level's value, "{p}" its chance percent
};

export type ModifierDefinition = {
  id: string,
  name: string,
  type: "modifier",
  effects: ModifierEffect[],
};

export type ElementEffect =
  | { kind: "addDamage", value: number }
  | { kind: "addDamagePerStack", stack: StackName, value: number }
  | { kind: "addStack", stack: StackName }
  | { kind: "mulTotalOnNthCast", n: number, factor: number }
  | { kind: "chanceMulTotal", p: number, factor: number }
  | { kind: "addDamagePerLowNumber", threshold: number, value: number }
  | { kind: "addDamageIfDistinctAtLeast", count: number, value: number };

export type ElementDefinition = {
  id: string,
  name: string,
  type: "element",
  description: string,
  effects: ElementEffect[],
};

export type Card = ElementDefinition | ModifierDefinition;

export type StageRule =
  | { kind: "halfValueAbove", threshold: number }
  | { kind: "silenceElement" }
  | { kind: "armor", value: number }
  | { kind: "regeneration", heal: number }
  | { kind: "halfFirstCast" }
  | { kind: "sealedSlot", slot: number }
  | { kind: "reflection", damagePerDuplicate: number }
  | { kind: "fortified", reductionPercent: number }
  | { kind: "disruption" }
  | { kind: "enrage", increasePerCastPercent: number, maxResistancePercent: number }
  | { kind: "evenHalved" }
  | { kind: "shadowVeil" }
  | { kind: "ancientWard", slot: number }
  | { kind: "chaos", numberReduction: number }
  | { kind: "lastStand", hpThresholdPercent: number, damageReductionPercent: number }
  | { kind: "bloodPact", healPerActiveModifier: number }
  | { kind: "arcaneBarrier", elementReductionPercent: number }
  | { kind: "unstableMagic", bonusEvery: number, bonusMultiplier: number, penaltyMultiplier: number }
  | { kind: "punishment", uniqueBonus: number, repeatedPenalty: number }
  | { kind: "ironWill", maxMultiplier: number };

export type StageStatus = "ready" | "cleared" | "failed";

export type StageState = {
  name: string,
  rule: StageRule | null,
  targetHp: number,
  castsRemaining: number,
  castNumber: number,
  totalDamage: number,
  numberDrawPile: NumberCard[],
  numberDiscardPile: NumberCard[],
  modifierDrawPile: ModifierInstance[],
  modifierDiscardPile: ModifierInstance[],
  numbers: NumberCard[],          // the current hand, five cards while ready
  modifiers: ModifierInstance[],  // the current hand, five instances while ready
  assignments: number[],           // slot -> index into modifiers; a permutation
  stacks: Partial<Record<StackName, number>>,
  status: StageStatus,
  seed: number,
};

export type StageConfig = {
  name: string,
  hp: IntegerRange,
  hpGrowthPerRound: IntegerRange,
  casts: number,
  rule: StageRule | null,
};

export type StageSetup = { name: string, hp: number, casts: number, rule: StageRule | null };

// run facts that scoring needs and a StageState does not hold
export type CastOptions = { gold?: number };

export type SlotResult = {
  slot: number,             // 0-based
  number: number,           // after half value and Mimic
  modifierName: string,
  level: ModifierLevel,
  damage: number,
  active: boolean,
  sealed: boolean,
  pending: boolean,         // a preview left out this modifier's chance effect
};

export type TraceStep = { source: string, description: string, total: number };
export type CastResult = {
  score: number,
  trace: TraceStep[],
  slots: SlotResult[],
  nextState: StageState,
};

export type CastPreview = {
  slots: SlotResult[],
  total: number,            // after deterministic element and boss effects
  slotTotal: number,        // the five slots added together, before the element
  elementBonus: number,     // what the element added to the slot total (0 when silenced)
  ruleAdjustment: number,   // what boss rules changed after the element: zero or negative
  chancePending: boolean,   // a chance effect was skipped
};
```

Notes:

- `ModifierCondition` and `ModifierAction` are unions because each member has different fields, and the `kind` field lets TypeScript narrow the type in a `switch`. The switches are exhaustive, so a new kind makes the compiler point to every place that needs a case.
- `ModifierEffect.text` is a presentation template, not logic: `describeModifier` replaces `{v}` with the action value at the instance's level and `{p}` with the chance percent.
- `run.ts` adds `ShopOffer`, and `state/game.ts` adds `Phase`, `CastReport` and `Game`.

Example: Pierce is `{ condition: always, action: mulDamage, values: [2, 2.5, 3] }`. High Roller is the same shape with a `numberAtLeast` condition and an `addDamage` action. Spread is `{ condition: always, action: addDamagePer (unit handSpread), values: [2, 3, 4] }`.

## Casting flow

1. `createStage(config, numberDeck, modifierDeck, seed)` shuffles each owned deck separately and deals five cards from each into `numbers` and `modifiers`. It sets `assignments` to `[0, 1, 2, 3, 4]`.
2. If a draw pile has fewer than `CAST_SIZE` cards, `deck.ts` combines that pile with its own discard pile and shuffles it. The other deck is untouched.
3. `assignModifier(state, modifierIndex, slotIndex)` swaps the modifier in the target slot with the modifier that was selected. The result is always a permutation.
4. `previewCast(state, element, definitions, options)` runs the same slot and element math with chance effects disabled, for the live projection. It never changes the stage or the seed. `options.gold` is the run's gold, for the modifiers that count it; `previewOf` and `applyFinalize` in `state/game.ts` pass `game.gold`.
5. `finalizeCast(state, element, definitions, options)` validates the assignment, calls `resolveCast`, adds the damage, moves both hands to their discard piles, decrements `castsRemaining`, increments `castNumber`, applies regeneration or blood pact when the stage continues, and deals the next hand.
6. `resolveCast`:
   - Draws the seeded slot for `disruption` or `chaos` before scoring, so the preview and the real cast pick the same slot. Only a real cast commits the advanced seed.
   - Applies `halfValueAbove` or `evenHalved`, then `chaos`, to each slot's number before modifiers.
   - Applies `mimicHighest` first within a slot: the slot counts as the hand's highest number (at half value if the rule applies), and the bonus is added.
   - Evaluates the modifier's condition against the slot, the five base numbers, the neighboring base numbers and the stage and run facts (enemy HP, casts made, deck sizes, gold). It never looks at another slot's modifier or damage.
   - Applies `addDamage`, `addDamagePer` (the value times the units counted; a count of zero leaves the slot inactive) or `mulDamage`, flooring after the multiplier. `ironWill` caps the cumulative multiplier per slot.
   - Seals the modifier for `sealedSlot` and the seeded `disruption` slot, keeping the number damage. `ancientWard` zeroes the slot's damage after its modifier resolves.
   - Sums the five slots, then applies `shadowVeil` (zero the highest-damage slot, leftmost wins ties) and `punishment` (`uniqueBonus` or `repeatedPenalty` per slot).
   - Applies the element's effects once, in data order.
   - Applies the cast-total rules in this order: `armor`, `halfFirstCast`, `reflection`, `fortified`, `enrage`, `lastStand`, `arcaneBarrier`, `unstableMagic`.
   - Returns a trace with one step per slot, then the element and boss adjustments.
7. Chance conditions roll `nextRandom(state.seed)` only on a real cast, and the next seed is returned in `nextState`. A preview reports `chancePending` and leaves those effects out; the slot's `pending` flag is set so the cast panel does not grey the card out.

Boss rules reach the code in four places:

- **Number rules:** `halfValueAbove` and `evenHalved` change the effective number before modifiers; `chaos` reduces one seeded slot's number.
- **Slot rules:** `sealedSlot` and `disruption` skip the modifier's effects but keep the number damage; `ancientWard` zeroes the slot's damage after its modifier resolves while `active` stays true; `ironWill` caps the cumulative multiplier; `shadowVeil` and `punishment` adjust slot damage before the sum.
- **Cast-total rules:** `silenceElement` and `arcaneBarrier` change only the element's contribution. `armor`, `halfFirstCast`, `reflection`, `fortified`, `enrage`, `lastStand` and `unstableMagic` then change the combined total, in the order listed above.
- **Post-cast rules:** `regeneration` and `bloodPact` are applied in `finalizeCast` after a cast that did not end the stage.

A new kind of boss rule needs a type in `StageRule`, a text in `describeRule`, a check in `isStageRule` in `save.ts`, an entry in `BOSS_RULES` if it should be in the pool, and a test.

## Game state and phases

`state/game.ts` holds the `Game`, including the current round number, and the rules of the run flow. The `apply*` functions are pure (a game in, a game out), and the store functions (`pick`, `finalize`, `assignModifier`, and so on) call them and notify the UI.

```
pick ──applyPick──▶ stage ──clear (any stage)──▶ shop ──next stage──▶ stage ...
                       │                              │
                       │                              └──after the boss──▶ next round, stage 1
                       └──out of casts──▶ lost
```

- **pick:** choose the immutable element. `applyPick` stores it outside both decks, deals the first stage from the starting decks, and starts the first stage.
- **stage:** `applyAssignModifier` and `applyFinalize` play the casts. Every finalize records a `CastReport` in `Game.lastCast` for the cast animation. Clearing any stage pays gold and opens the shop.
- **re-roll:** `applyReroll(game, seed)` returns the game unchanged unless nothing has been played yet (round 1, stage 1, cast 1, no damage). Then it is exactly `applyPick(createGame(seed), element.id)`, with a new starting modifier deck and a new first enemy. The popup allows three re-rolls per run (`REROLL_LIMIT`), counted in UI state, so the random deck cannot be fished for.
- **shop:** `applyBuy` handles modifier purchases, number-card changes, modifier upgrades and modifier removal. Every offer is bought once and leaves the shop. `applyNextStage` starts the next stage with the run's decks.
- **lost:** `restart` starts a new game.

The five slots always exist. There is no slot unlock, no pending card and no card placement step.

## Saving

A run in progress is saved to localStorage under the key `wizard-tower:save` after every action.

- **What is saved:** the whole `Game` as JSON (`SavedGame` in `state/save.ts`), with `version: 3` and a `savedAt` time. Number cards are saved as `{ kind: "number", value }`. Modifier instances are saved by `instanceId`, `cardId` and `level`, and the card definition is looked up in `data/` on load. The draw piles of both decks, both hands, the assignments and the seeds are saved, so a reload gives exactly the same next draws. `lastCast` and UI-only state are not saved, and the log keeps only its newest 200 lines.
- **When:** `update` in the store calls `persistGame` after every change. Only the stage and shop phases are saved. Choosing an element, losing and restarting delete the save.
- **Loading:** `main.ts` calls `resumeSavedGame()` once before the UI mounts. `deserializeGame` checks the version, the element, both owned decks (at least five cards), modifier card ids, levels, pile contents, the assignment permutation, hand sizes, offers and the phase/status pair. It returns `null` for anything that does not fit, so an old, edited or damaged save is ignored and the game starts fresh.
- **Old saves:** version-2 saves are rejected. There is no automatic conversion. A save that holds a modifier definition that no longer exists (the eight removed in v0.2) fails the card id check and is rejected the same way.
- **Failure:** `state/save-storage.ts` catches every storage error (missing, blocked, full), so saving never stops the game.
- **Starting over:** the UI's "Abandon run" button asks for confirmation and calls `restart`.
- **Tabs:** two tabs of the same game overwrite each other's save (the last write wins). This is accepted for the prototype.

## UI

`ui/app.ts` mounts the UI, keeps the UI-only state and the cast animation's playback, and handles clicks with one delegated listener. It calls the store functions and never changes state itself. Each screen is in `ui/screens/` (stage, pick, shop) and is built from the panels in `ui/components/`. Each panel is a function that takes the game and returns an HTML string, and `ui/html.ts` has `escapeHtml` for all text.

`src/style.css` holds the base styles shared by the screens. All colors, type sizes, spacing, radius, shadow, motion, the 44px tap size and the safe-area insets are custom properties in `ui/styles/tokens.css`; it defines 24 selectable palettes with explicit light and dark variants. `main.ts` imports tokens, then `style.css`, then `stage-layout.css`, then `components.css`. New styles use the tokens and not raw values. `index.html` sets `viewport-fit=cover`, and the page padding uses the safe-area insets so nothing sits under a notch or the home bar.

Every screen fits the screen height. `app.ts` puts a `fit-screen` class on `#app`, and `stage-layout.css` sizes `#app` to `100dvh` with no page scroll. Each screen is a grid with a fixed top, a middle that scrolls inside itself, and the buttons pinned at the bottom. On the stage screen the grid has three regions: the player panel, the tab section (the selected tab's content, `.tab-body`, scrolls) and the cast panel, which ends with the Finalize button (a lost run adds a fourth region for New game). The pick and shop screens use `screenShell` (top, `.screen-body`, optional buttons). When the viewport is 600px tall or less (which covers a phone on its side) the stage screen itself scrolls instead, so the cast panel is never clipped; the tab body then stops scrolling inside itself. Every part that scrolls has a `data-scroll-key`, and `app.ts` keeps each one's scroll position across re-renders as long as its key is the same.

The stage and shop screens have the player panel as their top row (the chosen element's icon and the game's title "Wizard Tower" on the left, the menu button at the other end, as a plain row without a box), and the pick screen has a title block with the seed. The menu button in the player panel opens a small menu with the color-theme selector first, then the run's seed, the sound switch, the music switch and volume slider, and Abandon run (not on a lost run). Gold is shown on the shop's Buy tab, and the element is described on the Decks tab. The 24 named palettes use the device's light/dark setting; the selected palette is stored under `wizard-tower:theme`, separately from the run and sound preferences. Whether the menu is open is UI state (`menuOpen` in `mountApp`), never saved, and other buttons close it (the sound and music switches and the theme selector keep it open).

The selected tab is UI state too (`activeTab` in `mountApp`), never saved. It starts on the Enemy tab (`DEFAULT_TAB` in `tab-section.ts`) and goes back to it after a finalize and when a stage starts. Each tab shows an icon and a word and keeps an `aria-label` and a title.

All UI-only state is one `UiState` object (`ui/ui-state.ts`) that `mountApp` builds on every render and passes to the views. Besides the menu, the tabs and the selected modifier, it holds the cast animation's view (`cast`), `pickElement` (the element selected on the pick screen, `null` meaning the first one) and `startingDecksOpen` (the starting popup, shown over the first stage after the pick, and closed by Start or Escape).

### Styling rules

- **Card buttons share one base** (`.slot` and `.choice` in `style.css`): the modifier hand and the shop options. A modifier shows a small `Modifier` badge (`typeBadge`). The pick screen has its own element buttons (`.element-pick`, in `components.css`).
- **Hover only where there is a pointer.** Hover styles are inside `@media (hover: hover)`, so touch screens do not keep a card highlighted after a tap.
- **Keyboard focus** shows a ring (`--focus-ring`) on every button and on the log.
- **Motion is short and optional.** Button transitions use `--ease-quick`, and `prefers-reduced-motion: reduce` turns off transitions, the press effect and the cast animation.
- **All buttons** use `touch-action: manipulation` (no double-tap zoom delay) and have no tap highlight.
- **The cast panel is compact.** The hand is five equal columns (their heights follow the screen height, `--number-height` and `--card-height`), so the panel fits above a phone's thumb without pushing the enemy panel off screen. On a short screen the note under the projected cast goes first, then the cards shrink (down to 84px, where the strips and a two-line modifier name still fit); at 600px of height or less the stage screen scrolls instead of shrinking further. Touch targets stay at least 44px.

### Other screens

- **Pick:** a title block (the title, with the seed under the scrolling body) and the four elements in one row of `.element-pick` buttons, each a big icon over its name in the element's color. The short explanation of the cast scrolls with the elements, so the row stays above the fold on a short screen. Tapping one only selects it (`select-element`, kept in `pickElement`); the selected element's description shows in a panel under the row, and the Choose button pinned at the bottom (`pick`) starts the run. After the pick, `startingDecksPopup` shows over the first stage: the starting modifier deck (grouped by definition, with levels) and the number-deck summary, so the player sees what the run starts with. The popup also shows the run's seed and has Start (or Escape) and Re-roll. Re-roll (`reroll` in the store, which calls `applyReroll`) starts a new run with a fresh seed from the clock and the same element. It only works before the first finalize; the popup allows three Re-rolls (`REROLL_LIMIT`, in UI state) and disables the button at zero. The popup is UI state only, so a reload during the first stage does not show it again.
- **Shop:** the player panel and two tabs (Buy, Decks) on top, the selected tab's content in the scrolling middle, and Next stage (or Begin Round) pinned at the bottom, with a tower progression panel above the button. The Buy tab lists every current offer with its price and disables what the player cannot afford. Buying a modifier adds an instance to the modifier deck; buying an upgrade or removal applies to the named instance. There is no placement step. The Decks tab shows both owned decks. The selected tab is UI state (`shopTab` in `mountApp`), never saved. Leaving the shop, restarting and abandoning reset it to Buy.
- **Lost:** the stage screen with a "Run over" panel (where the run ended and the gold left) under the cast panel, and New game in place of Finalize Cast.

### Cast animation

When a cast is finalized, `finalizeStage` in `state/game.ts` stores a `CastReport` in `Game.lastCast`: the trace, the score, the stage's damage before and after, and a copy of the game as it was just before the finalize (`before`, whose own `lastCast` is `null`, so reports never chain). It is never saved. Assigning a modifier, a pick and the next stage set it back to `null`.

`mountApp` notices a report it has not played yet when it renders (`playedCast` remembers the last one). Unless the player prefers reduced motion, it starts the animation:

- **The screen stays on the stage.** While it plays, the screen is drawn from `report.before` and not from the real game, so a cast that clears the stage or ends the run does not jump to the shop or lost screen first. The real game (already updated, and already saved) is shown when the animation ends.
- **Timing is a pure function.** `castTimeline` turns the trace into frames: one per trace step (each slot, then the element and boss adjustments), about 2 seconds for all of them with each step between 220 and 420 ms, then a drain frame of 600 ms and a 300 ms hold. `cast-playback.ts` runs the frames with timers and `requestAnimationFrame`.
- **How it draws.** Each step re-renders the Enemy tab with a `CastView` (the running total as a big number over the enemy picture, and what changed it), which restarts the CSS pop. The drain frame shakes the enemy and moves the HP meter and its label in place on every animation frame, without re-rendering.
- **Locked, and skippable.** While it plays, the cast panel and Finalize are off (`isLocked` in `ui-state.ts`), and any tap anywhere skips the animation and does nothing else. The Enemy tab is the one showing, because a finalize resets the tab to it.
- With `prefers-reduced-motion: reduce` the animation is skipped completely, and the CSS animations are disabled too.
- The log still gets every trace step as text.

### Sound effects

`ui/audio/sound.ts` plays the sound effects with the Web Audio API. Every effect is built from a few short tones; there are no recorded sound-effect files yet.

- **Unlocking.** Browsers start audio only after a tap, so the click listener in `mountApp` calls `unlockMusic()` first (which calls `unlockAudio()`), even before the "any tap skips the animation" check.
- **Played at the moment of the event, never from `render`.** The click handler plays the finalize, assignment, buying and light tap sounds. The cast playback handlers play each step, the hit, and then the clear or lost sound when the animation ends or is skipped. The reduced-motion path plays the hit and the result once per cast report.
- **Rising steps.** Each trace step of a cast sounds a little higher than the last (`1 + steps * 0.08`, at most one octave up).
- **Mute.** The player's choice is kept under `wizard-tower:muted` in localStorage, separate from the run's save so abandoning a run keeps it.
- The sound effects have no tests, since they need a browser.

### Music

`ui/audio/music.ts` plays four bundled loops, one per part of the game: `title.m4a` (pick and lost), `stage.m4a` (mob stages), `boss.m4a` (the boss stage) and `shop.m4a` (the shop). `musicTrackFor(game)` is the pure mapping from the game to a track. `app.ts` calls `setMusicTrack` at the end of every render with the game that is showing, so while a cast animation plays the stage keeps its loop, and the next screen's loop fades in when the animation ends.

- **Files.** The loops are in `public/audio/`. `npm run audio` (`scripts/audio/generate.mjs`) writes them from code and encodes them with macOS's `afconvert`; it is outside `src` and not part of the build. Replace a file to swap a track, or change the generator and run it again. The loops are seamless: note tails and the reverb taps wrap around the end.
- **One Web Audio player.** Playback goes through the same `AudioContext` as the effects (`getAudioContext` in `sound.ts`): each loop is fetched once, decoded with `decodeAudioData`, and looped through its own gain node. This gives a working volume slider on iOS, where an `<audio>` element's volume is read-only, and lets a track change crossfade over 0.6 s.
- **Unlocking and failure.** `unlockMusic()` runs at the start of every click, like `unlockAudio()`, and starts the loop the current screen wants. A missing file, a blocked context or a decode error stays silent and the game still runs. A successful load is kept, and a failed one is dropped so a later tap tries again.
- **Switch and volume.** The menu's Music switch and volume slider are stored under `wizard-tower:music-muted` and `wizard-tower:music-volume`, separate from `wizard-tower:muted` and the run's save, so they survive abandoning a run. The slider changes the playing loop live through its gain node and updates its percentage without re-rendering the menu while it is dragged.
- **Mapping test.** `src/tests/ui/music.test.ts` covers the phase and boss-stage mapping and the volume clamp; playback itself needs a browser.

### Stage screen

The stage screen is one portrait screen that fits a phone without scrolling the page (on a very short screen the stage screen scrolls inside the page; see the layout rules below). Top to bottom:

1. **Player panel:** the element's icon, the game's title and, at the other end, a menu button (the color theme, the run's seed, the sound switch, the music switch and volume, and Abandon run).
2. **Tab section:** a row of three flat tabs (combat log, enemy view, decks), each an icon with a word, above one content area that takes the remaining height. The selected tab has an accent line under it. The enemy view is one framed card: the picture covers the whole card, with the uppercase name and the `R1 · Stage 1/3` line in a header over it and, along the bottom, the green HP bar, then the stage's rule (with a sparkle, or "No stage rule") and the HP as numbers. The header and the status row have no hard edge: their panel-colored backgrounds fade into the picture, so the art runs behind the text.
3. **Cast panel:** the casts left as filled circles; the five columns of the hand, each one frame with a fixed number card (a Roman numeral in an arch; not a button), a link with the slot's projected damage (`↓ 12`) and the modifier assigned to it (level, icon and name; greyed out when its condition does not fire, except a chance modifier in the projection); and the projected cast card: the slot total plus what the element adds (and what a boss rule takes), the projected total, a note that chance effects are not included, and the Finalize Cast button.
4. **Action bar:** Finalize Cast lives inside the projected cast card. Once the run is lost there is no projected cast, so New game gets its own region under the "Run over" panel.

The modifier cards are shown in slot order, so a swap is two taps on two cards: the first tap selects a modifier (`select-modifier`), the second taps another card (`assign-slot` on that card's slot), which is the store's `assignModifier` swap. Tapping the selected card again deselects it. While a modifier is selected, its column is lit, the numbers and links of the other columns are dimmed, and a bubble under the hand says what the modifier does.

UI rules for this screen:

- **Modifier cards can be dragged.** `ui/drag.ts` (set up once in `app.ts`) lets the player hold a modifier card, move it over another column and let go to swap the two, which is the same `assignModifier` as the two taps. It uses pointer events on `window`, a move of 8 pixels starts a drag (so a tap stays a tap), and the click that follows a drag is ignored. Nothing in the game or the screen changes until the drop: while the card is held only its own style and the column under it (`is-drop-target`) change, directly on the elements, because every change of the game draws the whole screen again. A drop outside a column, or a cancelled pointer, puts the card back. Nothing can be dragged while a cast plays. Taps stay the way to swap with a keyboard or a screen reader.

- **The cast panel only shows with the Enemy tab.** The Combat Log and Decks tabs hide it (and Finalize Cast) so they get the whole screen; the stage screen then has the class `no-cast`. A lost run keeps its "Run over" panel and New game button on every tab.
- **The selected tab is UI state**, kept in the UI layer. It is not in `Game` and is never saved. It starts on the Enemy tab, and the UI returns to it after a finalize and when a stage starts.
- **A new hand is dealt with an animation.** Each cast (and each new stage) deals new cards: the five number cards drop into place one after another, then the five modifier cards rise into place. `app.ts` keeps the key of the last dealt hand (`handKey` in `ui/animation/deal.ts`) and sets `UiState.deal` once per new hand, so selecting, swapping or switching tabs never replays it. It waits behind the starting decks popup, and is skipped with reduced motion or when the cast panel is hidden.
- **The page never scrolls.** The screen is sized to the viewport height (using the dynamic viewport unit and safe-area insets), and only the log, the deck list and the tab body scroll inside their own area. The enemy image shrinks on short screens so the HP meter keeps its size. At 600px of height or less (a phone on its side, or a portrait phone whose browser bars leave too little) the whole stage screen scrolls instead, because the cast panel and Finalize cannot all fit; the tab body then stops scrolling inside itself.
- **Icon-only tabs and buttons need accessible labels.**
- The UI still never computes scores or chance rolls itself; it reads them from the game state, the preview and the trace.

## Testing

- Vitest, with `npm run test:run` for a single run.
- **Balance simulator** (`scripts/balance/`): a bot plays whole runs with the real game code, and `npm run balance` prints how the elements, enemies and bosses hold up. It lives outside `src/` and is not in `tsconfig.json`'s `include`, so it is not part of `npm run build`, the tests or the deploy. It runs with `npx --yes tsx`.
  - `bot.ts` has the bot with three play styles: natural (the dealt order), greedy (swaps pairs while that helps) and smart (tries every order of the five modifiers, scoring hands with chance cards by their average over several seeds). The shop ranks offers by the damage they add per gold on a made-up four-cast stage, counting modifier purchases and upgrades 1.3 times as much as number cards and removals, and it calls the game's own functions. It uses the real scoring path, not a separate formula. A shop that aimed at the win chance against the next boss was tried and did worse, because the steep curve turned hand luck into noise.
  - `run.ts` has the modes: `seed`, `sample --seeds N`, `mobs --seeds N`, `bosses --seeds N`, and `all`. `--seed N` sets the seed and `--cap N` stops a run after N stages cleared. `sample` also prints a per-modifier table for the smart style (how often a run starts with and ends with the card, how often it fires, and the damage it adds per draw; chance modifiers are not measured because the preview does not roll them). `mobs` and `bosses` fight each mob or boss rule with the starting decks and print the win rate and a power table (damage over all casts as a share of the enemy's HP, so an easy fight and a close one differ even when both are won); `--round N` uses that round's HP and `--style NAME` picks the play style (default greedy, which matched smart and is faster). `--tune` (repeatable) changes one number of an element, a boss rule or a modifier for one run only, so a tuning idea can be compared with the baseline without editing `src/` or the tests: `--tune earth.addDamagePerLowNumber=16`, `--tune rule.chaos.numberReduction=7`, `--tune mod.amplify.values=6,9,12` (one number sets level 1 only, three set every level) or `--tune mod.high_roller.value=7`. A wrong name prints the names or numbers that can be tuned.
  - The bot has no plan beyond the next few casts, and over 70 seeds per element it is only about 0.3 stages better than the first version, so compare elements, enemies and tuning changes with each other and not with how a person does. A changed modifier or tuning number is picked up automatically.
- Tests live in `src/tests/`, grouped by the source area they cover (`*.test.ts`). `src/tests/core/test-helpers.ts` has `makeState`, `numberCards` and `modifierHand` for building a stage state.
- Chance tests use fixed seeds found by searching for one whose first roll hits or misses, so lucky effects are tested deterministically.
- The reference casts from the overview are the anchor tests for the scoring engine.

## Tooling

- Vite for dev server and build
- TypeScript in strict mode
- Vitest for tests
- Plain CSS with vanilla TypeScript for the UI
- GitHub Pages for hosting: `.github/workflows/deploy.yml` runs the tests and the build on every push to `main` and publishes `dist/`. `vite.config.ts` sets `base: "./"` (relative URLs), so the site works from a subfolder. In the repo's settings, Pages must be set to deploy from GitHub Actions.

## First test cases

The reference casts from the overview. With Fire and no boss rule, using level-1 modifiers:

- Cast 1: numbers `6, 7, 4, 2, 5` and modifiers `High Roller, Amplify, Pierce, Underdog, Crescendo` in slot order score **95**.
- Cast 2: one burn stack, numbers `1, 1, 8, 3, 6` and modifiers `Underdog, Pair Bond, High Roller, Amplify, Pierce` in slot order score **106**.
- Swapping Underdog and Crescendo in cast 1 scores **81**, which proves the assignment matters.
- Sealing slot 1 in cast 1 scores **85**, and the slot still deals its base number.
- With half value above 5 in cast 1, the numbers become `3, 3, 4, 2, 5` and the cast scores **78**.
