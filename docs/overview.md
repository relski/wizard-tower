# Wizard Tower: Prototype Project Document

Working title. Browser game, TypeScript, mobile-first. Draft v0.1, December 8, 2026.

Version history:

- v0.1 initial prototype

## 1. Pitch

You are a wizard who wakes outside a tower with no memory. The only thing you carry is a worn deck of cards, and when you hold them, spells come naturally. You walk inside and climb. Each round is harder than the last, and each death sends you back outside with fragments of memory that unlock new cards and starting options.

It is a roguelike in the spirit of Slay the Spire and Balatro: your magic is assembled from cards, and every run you rebuild into something new.

## 2. Prototype goals

The prototype exists to answer one question: **is pairing five numbers with five modifiers, and choosing when to upgrade or thin the modifier deck, fun?**

Success criteria:

- A player can clear a round (three stages) in under 5 minutes.
- Every cast involves a real decision: which modifier goes on which number, and which modifier to buy, upgrade or remove.
- Changing the modifier assignment visibly changes the score, and the player can see why.
- Each of the four elements plays noticeably differently.
- The game is comfortable to play with one thumb on a phone.

## 3. Core mechanics

### Terms

- **Number deck:** the run's collection of number cards (values 1 to 9). It is shuffled into a draw pile at the start of every stage.
- **Modifier deck:** the run's collection of modifier instances. It is shuffled into its own draw pile at the start of every stage.
- **Modifier instance:** one owned copy of a modifier definition (`{ instanceId, cardId, level }`). Two copies of the same definition are separate instances with separate levels.
- **Cast:** one attack. A cast draws five numbers and five modifiers, pairs them, previews the damage, and releases one combined result.
- **Slot:** one of the five fixed number positions in a cast. The five numbers keep the order they were drawn; the player moves the modifiers between slots.
- **Stage:** one enemy with HP. Cleared by dealing enough total damage within the cast limit.
- **Round:** two mob stages and then a boss stage. A run is a series of rounds.
- **Gold, shop:** a cleared stage pays gold, and the shop is where the gold is spent (see Gold and shop).

### Run start

1. Pick one element; it stays outside both decks and cannot be removed or reordered.
2. Receive the starting number deck (14 cards) and the starting modifier deck (10 instances).
3. A popup shows the element, the starting modifier deck, the number-deck summary and the run's seed. Start begins play; Re-roll starts a new seed with the same element, which rolls a new modifier arrangement and first enemy.

### Number deck

The starting number deck has two copies of each value from 1 to 7: 14 cards. Number cards are never upgraded and have no type or suit. The shop can add a high number card (6 to 9) or remove the lowest number card. The number deck must keep at least **five** cards, because a cast always draws five.

### Modifier deck and levels

The starting modifier deck has 10 instances: two copies of each of Amplify, Pierce, High Roller, Underdog and Crescendo. That allows two full casts before the first reshuffle and five basic patterns to learn.

A modifier instance has a level from 1 to 3. Level 1 is the base effect, level 2 improves it and level 3 is the maximum. Upgrading one copy does not upgrade the other copies of the same definition. Buying a modifier adds a new instance to the deck; it does not take a permanent slot. Only five are drawn per cast, so a larger modifier deck trades consistency for variety. The modifier deck must keep at least **five** instances.

### Cast flow

1. If a deck's draw pile has fewer than five cards, shuffle that deck's remaining draw pile together with its own discard pile. Each deck reshuffles independently.
2. Draw five numbers and five modifiers.
3. The five numbers fill slots 1 to 5 in the order drawn and do not move during the cast.
4. The five modifiers are assigned one per slot. The player can move any modifier to any slot before finalizing; every modifier is used exactly once.
5. The screen shows each slot's damage and the projected total. Chance effects are not included in the projection, so the final cast can be higher.
6. The player presses **Finalize Cast**. The cast resolves, the five numbers go to the number discard pile and the five modifiers go to the modifier discard pile.
7. A new hand is dealt if the stage continues. When a stage is cleared, failed or saved, the hand is empty.

### Cast resolution order

The engine resolves a cast in this fixed order:

1. **Effective number.** Start with the number card's value. A stage rule such as half value above a threshold changes it before modifiers. Reforge then adds its bonus to the paired number.
2. **Slot effects.** For each slot, resolve the assigned modifier. Flat additions are applied before that modifier's multiplier. A conditional modifier that does not activate leaves the slot with its number value, not zero.
3. **Hand and neighbor conditions.** Conditions that compare the five numbers use the five **base** number values from the hand, before modifiers. Reforge only changes the slot it is paired with. Neighbor conditions use the base number of the previous slot.
4. **Slot sum.** Add the five slot damage values. Scores are whole numbers: floor after every multiplication.
5. **Element.** Apply the chosen element's cast-level effect once to the combined total. A silenced element does nothing.
6. **Boss rule.** Apply armor, half first cast and any other rule that changes the combined total. Sealed slot and half value are applied in the slot steps.
7. **Stage bookkeeping.** Add the damage, update casts remaining, determine clear or fail, pay gold on a clear, apply regeneration when the stage continues, and open the shop.

There is no channel-size multiplier and no backfire. The five-slot structure is the whole attack.

### Elements

| Element | Identity | Numbers |
| --- | --- | --- |
| Fire | **Burn:** each cast adds a burn stack, and later casts gain bonus damage per stack | +25 cast damage, +8 per burn stack, then gain a burn stack |
| Ice | **Rhythm:** every 2nd cast is frozen and scores a large multiplier | +15 cast damage, 2nd cast ×3 (applied after the +15) |
| Lightning | **Surge:** a chance to double the cast, plus a bonus on varied hands | +24 cast damage, 30% chance of ×2, +15 if the five-number hand has at least three distinct values |
| Earth | **Reserves:** a consistency effect that rewards low numbers | +20 cast damage, +5 for each number card of value 1, 2 or 3 in the hand |

The element is applied once per cast to the five-slot total, not once per slot. A boss rule can silence the element; Conduit and Resonance then do not activate.

### Modifier roster (34 definitions)

Every modifier is one effect. Level values are in brackets. `{v}` in an effect is the value for the instance's current level. Definitions are data, and the 34 cards enter the run through the shop; only the ten starter instances are owned at the start.

**Direct damage and number manipulation**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Amplify** | +6 damage | +9 | +12 |
| **Pierce** | ×1.25 slot damage | ×1.40 | ×1.55 |
| **Reforge** | Add +1 to the paired number before other checks | +2 | +3 |
| **Steady** | +4 damage | +6 | +8 |
| **High Roller** | +10 if the number is 6 or 7 | +16 | +22 |
| **Underdog** | +14 if the number is 1 or 2 | +20 | +26 |
| **Odd Spark** | +6 if the number is odd | +9 | +12 |
| **Even Keel** | +6 if the number is even | +9 | +12 |
| **Precision** | ×1.5 if the number is exactly 4 | ×1.75 | ×2 |
| **Critical** | 20% chance of ×2 slot damage | 25% | 30% |
| **Jackpot** | 10% chance of ×3 slot damage | 15% | 20% |

**Slot position and neighbors**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Opener** | +12 in slot 1 | +18 | +24 |
| **Center Stage** | +8 in slot 3 | +12 | +16 |
| **Crescendo** | +12 in slot 4 or 5 | +18 | +24 |
| **Momentum** | +10 if this number is higher than the previous slot's | +15 | +20 |
| **Backbeat** | +10 if this number is lower than the previous slot's | +15 | +20 |
| **Sequence** | +15 if this number is exactly 1 higher than the previous slot's | +22 | +30 |
| **Mirror** | +15 if this number matches the mirrored slot (1↔5, 2↔4; slot 3 never) | +22 | +30 |
| **Chain Reaction** | +5 if this slot's damage is higher than the previous slot's final damage | +8 | +12 |

**Hand pattern and cast timing**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Pair Bond** | +10 if another slot has the same number | +15 | +20 |
| **Lone Wolf** | +10 if no other slot has the same number | +15 | +20 |
| **Apex** | +12 if tied for the highest number | +18 | +24 |
| **Bedrock** | +12 if tied for the lowest number | +18 | +24 |
| **Ladder** | +8 if either adjacent slot differs by exactly 1 (once) | +12 | +16 |
| **Exact Pair** | +16 if this number appears exactly twice | +24 | +32 |
| **Triplicate** | +20 if this number appears at least three times | +30 | +40 |
| **Spectrum** | +15 if all five numbers are different | +22 | +30 |
| **Overtake** | +10 if this number is above the hand average | +15 | +20 |
| **Pulse** | +10 on every 2nd cast of a stage | +15 | +20 |
| **Triad** | +20 on every 3rd cast of a stage | +30 | +40 |

**Element, stage and armor**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Conduit** | +5 if the element is active and not silenced | +8 | +12 |
| **Resonance** | ×1.15 slot damage if the element is active and not silenced | ×1.25 | ×1.35 |
| **First Blood** | +8 on the first cast of a stage | +12 | +16 |
| **Armorbreaker** | Ignore 5 points of the boss's armor this cast | 8 | 12 |

Rules for the roster:

- A condition that is not met never erases the slot's number damage.
- Chance modifiers use the seeded RNG.
- Multipliers apply to their assigned slot only.
- Flat additions are applied before the modifier's multiplier.
- "Highest", "lowest", "same" and "unique" use the five base numbers drawn for the cast.
- Tied highest and tied lowest bonuses apply to every tied slot.
- Slot 1 has no previous slot, so Momentum, Backbeat, Sequence and Chain Reaction cannot activate there. Slot 5 has no next neighbor, so Ladder can only use its left neighbor.

### Enemies and boss rules

A round has two mob stages and then the boss. Each mob stage picks a random mob from one shared pool (never the mob just fought), and the boss stage picks a random boss plus one random boss rule. Enemy HP grows each round.

| Enemy | Starting HP | HP added per later round | Casts | Rule |
| --- | --- | --- | --- | --- |
| Goblin Scout | 230–270 | 20–30 | 4 | none |
| Tower Bat (short fight) | 170–200 | 15–25 | 4 | none |
| Bog Slime (long fight) | 340–380 | 30–40 | 6 | none |
| Stone Golem | 280–320 | 30–40 | 5 | none |
| Shield Knight | 280–320 | 30–40 | 5 | none (the old multiplier cap is gone) |
| Crystal Gargoyle | 260–300 | 20–30 | 5 | half value above 5 |
| Skeleton Guard | 250–290 | 25–35 | 4 | none |
| Cave Spider (weak fight) | 200–240 | 20–30 | 4 | none |
| Cinder Imp (short fight) | 190–220 | 15–25 | 4 | none |
| Ghoul Crawler (long fight) | 290–330 | 30–40 | 5 | none |
| Rusted Knight (tank) | 320–360 | 35–45 | 5 | none |
| Shadow Wisp | 260–300 | 30–40 | 5 | half value above 6 |
| Any boss (8 of them) | 400–500 | 50–75 | 5 | one seeded random boss rule |

The six boss rules kept or adapted for the dual-deck system:

- **Half value above:** number cards above the threshold count as half value (rounded down) before their modifier is applied.
- **Silenced element:** the element's cast-level effect does not trigger. Conduit and Resonance do not activate.
- **Armor:** every cast loses 20 damage, never below 0, after slot and element effects. Armorbreaker reduces this loss for the cast.
- **Regeneration:** the boss heals 30 HP after every cast that does not end the stage.
- **Half first cast:** the first cast of the stage deals half damage.
- **Sealed slot:** the modifier in slot 1 does not activate, but the slot still deals its number's base damage.

The rules that only existed for Unstable cards or the old channel multiplier (`unstableLimitDelta`, `extraUnstable`, `backfireCost`, `multiplierCap`) are removed.

### Gold and shop

**Gold.** Clearing a stage pays 15 gold plus 5 for every cast left over, the boss included.

**Shop.** Every cleared stage opens the shop, the boss included. Each offer can be bought once, and then leaves the shop:

| Offer | Price |
| --- | --- |
| A random modifier definition added as a new instance (preferring definitions not owned) | 20 |
| Add a number card (6 to 9) to the number deck | 20 |
| Remove the lowest number card from the number deck (only while more than five remain) | 15 |
| Upgrade a random owned modifier instance to its next level (only level 1 or 2) | 25 / 40 |
| Remove a random owned modifier instance (only while more than five remain) | 10 |

There is no item category, no loadout slot and no slot unlock. Selling cards and the free card reward stay gone: the shop is the only way to change either deck.

### Reference casts (test cases)

These use Fire and no boss rule. All modifiers are level 1. They are the anchor tests for the scoring engine.

**Cast 1.** Numbers `6, 7, 4, 2, 5`; modifiers in slot order `High Roller, Amplify, Pierce, Underdog, Crescendo`.

- Slot 1: 6 + 10 = 16
- Slot 2: 7 + 6 = 13
- Slot 3: 4 × 1.25 = 5 (floor)
- Slot 4: 2 + 14 = 16
- Slot 5: 5 + 12 = 17
- Slots total: 67
- Fire: +25 = **92**, then gain a burn stack.

**Cast 2** (one burn stack). Numbers `1, 1, 8, 3, 6`; modifiers in slot order `Underdog, Pair Bond, High Roller, Amplify, Pierce`.

- Slot 1: 1 + 14 = 15
- Slot 2: 1 + 10 (another slot has a 1) = 11
- Slot 3: 8 + 10 = 18
- Slot 4: 3 + 6 = 9
- Slot 5: 6 × 1.25 = 7 (floor)
- Slots total: 60
- Fire: +25 + 8 for one burn stack = **93**, then gain a second stack.

**Order test.** Swap Underdog and Crescendo in cast 1: slot 4 becomes 2 + 12 = 14 and slot 5 becomes 5 with Underdog inactive = 5. Slots total 53, Fire adds 25, so the cast scores **78**. This proves the modifier assignment changes the result.

**Sealed slot test.** Seal slot 1 in cast 1; High Roller does not activate and slot 1 is 6. Slots total 57, so the cast scores **82**.

**Half value above 5 test.** In cast 1, the numbers become 3, 3, 4, 2, 5. High Roller no longer sees a 6, so slot 1 is 3. Slots total 50, so the cast scores **75**.

## 4. Prototype scope

**In scope**

- 4 elements, 34 modifier definitions with three levels each, and 8 bosses with 6 boss rules
- Number deck of 14 cards (two each of 1 to 7), no Unstable cards
- Modifier deck of 10 starter instances (two each of five definitions)
- Dual-deck casting: five numbers, five modifiers, reorderable modifiers, live preview, Finalize Cast
- Independent draw and discard piles for both decks, with a five-card minimum and per-deck reshuffling
- Repeating rounds of 2 random mobs and then a random boss with one random rule; enemy HP grows each round
- Gold, a shop after every cleared stage, modifier purchases, upgrades and removal, and number-deck changes
- Autosave of the run in progress to localStorage (version 3), resumed when the page loads; Abandon run
- Sound effects for the main actions, with a mute switch, plus phase-based background music with its own switch and volume
- Mobile-first UI with a cast-building screen and a cast animation

**Out of scope for now**

- Potions, meta-progression, and memory fragments
- Tower story content and recorded sound effects (the current sound effects and music loops are generated)
- Permanent modifier upgrades or account-wide progression
- New elements, enemy types, or additional boss rules
- Multiplayer

**Stage screen layout**

The stage screen is built for a portrait phone and must fit on one screen without scrolling the page. From top to bottom:

- **Player panel (one row):** the chosen element's icon and the game's title, with the menu button at the other end (the color theme, the run's seed, Sound on/off, Music on/off with a volume slider, and Abandon run). Gold is on the shop's Buy tab.
- **Tab section:** three flat tabs, each an icon with a word, over one content area that takes the remaining height:
  - *Combat log:* the newest 30 lines of the log, newest at the bottom.
  - *Enemy view:* one card with the enemy image (the round and stage, and the stage's rule or "No stage rule", over its corners), its name, its HP as numbers and the HP meter.
  - *Decks:* the chosen element, then both owned decks as cards: one number card per value (the same card as in the cast hand) with its number of copies under it, and one row per owned modifier instance, with a card on the left (level, icon) and its name and current effect on the right.
- **Cast panel:** the casts left as filled circles; the five fixed number cards as Roman numerals; the modifier assigned to each number under it (level, icon, name and the slot's projected damage, greyed out when its condition does not fire); both decks' draw and discard counts; and the projected cast card with the slot total plus the element's bonus, the projected total, a note that chance effects are not included, and **Finalize Cast** at the bottom of the card.

The Enemy tab is the default. After a finalize and when a stage starts, the view returns to the Enemy tab. Tapping a modifier selects it (its column lights up, the other numbers dim, and a bubble says what it does); tapping another modifier swaps the two, so a swap is two taps. The number cards never move. The selected tab is not saved.

**Cast animation**

When a cast is finalized, the Enemy tab plays it. The enemy picture shows the running damage total as a big number that pops at each step (each slot, then the element and boss adjustments, with a line saying what changed it). Then the enemy shakes and its HP meter drains by the damage dealt. While the slots are added up, the columns of the cast hand glow one after another from left to right, each one flaring up as its slot is scored; once the damage is totaled (when the enemy is hit), all the glowing columns fade out at the same time. The whole animation takes about three seconds. The screen stays on the stage until it ends, even when the cast clears the stage or ends the run. The cast panel and Finalize are off while it plays, and a tap anywhere skips it. For players who prefer reduced motion the animation is off completely. Each step has a sound that rises in pitch, and the hit, a cleared stage and a lost run have their own. The combat log always has every step as text.

**Audio**

Sound effects are synthesized with the Web Audio API and cover the main actions (a rising step per cast step, the hit, a cleared stage, a lost run, taps, coins and placing a card). Background music is four short bundled loops — title/pick, stage, boss and shop — and the loop crossfades when the screen changes; while a cast animation plays, the stage keeps its music until the animation ends. The menu has a separate Music switch and a volume slider, stored apart from the sound switch, so a player can keep the effects while muting the music, or the reverse. Browsers start audio only after a tap, so nothing is heard until the player first taps the screen.

**Other screens**

- **Pick:** the four elements in one row, each a big icon over its name in the element's color. Tapping one selects it and shows its description under the row, and a Choose button pinned at the bottom starts the run. A popup then shows the starting modifier deck, the number-deck summary, the run's seed, and Start and Re-roll.
- **Shop:** the player panel and two tabs (Buy, Decks), with Next stage (or Begin Round) pinned at the bottom. A "Tower progression" panel shows the round and the four steps (Enemy 1, Enemy 2, Boss, Next Round). The Buy tab lists the modifier, number-card, upgrade and removal offers with prices. Buying happens at once; there is no card placement step.
- **Lost:** the stage screen with a panel saying where the run ended, and New game in place of Finalize Cast.

## 5. Technical approach

- **Language:** TypeScript.
- **Platform:** browser, mobile-first (portrait layout, large tap targets).
- **Structure:** a pure-logic game core with no UI dependencies (decks, cast hand, slot scoring, stage state, shop), and a separate UI layer.
- **Rendering:** DOM and CSS, since the game is mostly cards, text and number animation.
- **Tooling:** Vite for the dev server and build, Vitest for tests, a balance simulator (`npm run balance`), and GitHub Pages for hosting.
- **Data-driven content:** modifiers, elements, enemies and tuning numbers are data. Adding a modifier means adding a definition with a condition, an action and level values, not changing the scoring engine.
- **More detail:** see [architecture.md](./architecture.md).

## 6. Data model

- **NumberCard:** `{ kind: "number", value }`.
- **ModifierDefinition:** id, name, type (`modifier`), and effects. Each effect is a condition, an action and a text template with level values.
- **ModifierInstance:** `{ instanceId, cardId, level }`, where level is 1, 2 or 3.
- **ElementDefinition:** id, name, type (`element`), description and cast-level effects.
- **StageRule:** one of the six boss rules.
- **StageConfig / StageSetup:** name, HP range, per-round HP growth, casts and an optional rule.
- **StageState:** the current cast's number and modifier hands, the modifier assignments, both decks' draw and discard piles, HP, casts remaining, cast number, total damage, burn stacks, status and the RNG seed.
- **CastResult:** score, trace, per-slot damage and the next stage state.
- **ShopOffer:** a modifier purchase, a number-card add or removal, or a modifier upgrade or removal.
- **Game:** the phase, run seed, round and stage index, element, number deck, modifier deck, next instance number, gold, current stage, shop offers and log.

## 7. Milestones

1. **Dual-deck core:** types, number and modifier decks, cast hand, assignment, slot scoring, elements and boss rules. *Done.*
2. **Run flow:** shop offers, modifier upgrades and removal, number-deck changes, gold. *Done.*
3. **Save format 3:** serialize and validate both decks, levels, piles, hands and assignments. *Done.*
4. **UI:** cast-building screen, deck screen, shop, pick screen, cast animation. *Done.*
5. **Tests and simulator:** reference casts, deck cycling, assignment validation, scoring conditions, save round-trips, and a simulator that uses the real scoring path. *Done.*
6. **Playtest and tune:** modifier values, element values, deck sizes, upgrade prices, enemy HP and pacing.

## 8. Risks

- **Slot modifiers can run away.** Five independent slot multipliers multiply five separate numbers, not one total, so the risk is lower than a single global multiplier. Keep cast-level multipliers rare and check the simulator's median and high-roll damage.
- **Hand-pattern modifiers can be dead.** Conditions such as Exact Pair or Spectrum depend on a random five-card hand. The base number value keeps a dead modifier from erasing the slot, but the card can still feel weak. The simulator should track each modifier's contribution.
- **Modifier deck size trades consistency for variety.** A 10-card deck draws each starter copy in about half of the casts. Buying more modifiers dilutes the good ones. The shop's removal offer and the five-card minimum are the control knobs.
- **Upgrade pricing.** Upgrading a specific copy is strong but does not widen the deck; buying a new modifier widens it. The 25/40 prices are placeholders and need a human playtest.
- **Element balance.** The element applies once to a five-slot total, so Ice's ×3 and Fire's stack scaling were authored for the old formula. The numbers are placeholders until the simulator has been run on the new scoring path.
- **No free growth.** The shop is the only way to improve either deck, and a stage pays 15 gold plus 5 per unused cast. A run that cannot afford a useful offer is stuck with its starting cards.
- **Boss rule strength.** Armor and Silenced element can hurt slot-heavy builds differently; Regeneration punishes slow decks. The six rules are not equally hard, and every boss shares the same numbers for now.
- **Touch assignment.** Rearranging five modifiers on a narrow screen must stay a two-tap operation. Drag-and-drop is not required.
- **Text prototype limits.** A text-heavy UI can hide feel problems that animation would fix, and the reverse.

## 9. Decisions and rejected ideas

- **Channel deck with Unstable cards:** removed in v0.12. The push-your-luck channel was replaced by five fixed number slots and a modifier-assignment decision.
- **Permanent loadout:** removed. Modifiers are drawn each cast, so a card is not permanently stuck in one slot.
- **Items:** removed as a category. Useful item effects were folded into modifier definitions (First Blood, Amplify, Pulse and so on).
- **Loadout slot unlocks:** removed. All five slots exist from the start.
- **Backfire and Unstable tolerance:** removed. A conditional modifier that misses only loses its bonus; it never zeroes the cast.
- **Channel-size multiplier:** removed. The five-slot sum replaces the power × multiplier model.
- **Pairing numbers and modifiers:** chosen. The number order is fixed and the player moves modifiers, so assignment is the core decision.
- **Modifier levels:** chosen over permanent upgrades. Each owned copy has its own level, and the shop upgrades one copy.
- **Starting modifier deck:** 10 instances, two copies each of five definitions. Chosen so the first two casts show five basic patterns and the first reshuffle is a visible moment.
- **Five-card minimum per deck:** chosen so a full cast can always be dealt. Removing cards is allowed only while the deck stays above the minimum.
- **Seeded randomness:** all randomness goes through a seeded generator, so runs, chance modifiers and tests are repeatable.
- **Saving:** the whole game state is saved after every action while a run is in progress. The save format is version 3 and old version-2 saves are rejected safely.
- **Music:** four generated loops (title, stage, boss, shop) bundled as small files and played through Web Audio, with a separate switch and volume. Chosen so the repository needs no licensed music but the music can still be replaced file by file.
- **Project name:** Wizard Tower. The save, sound and music keys use the `wizard-tower:` prefix.

## 10. Open questions

- Are the 34 modifier definitions the right first pool, or should some be added after the core set is balanced?
- Is the 10-card starting modifier deck the right size, and are the upgrade prices (25/40) right?
- Do the new element numbers hold up once the simulator runs with five-slot scoring?
- Should a cast-total multiplier cap return as a specific boss rule, or stay removed?
- Does the shop need a way to sell a modifier, or is paid removal enough?
- Should the projected total show a chance-adjusted range instead of a no-chance lower base?
