# Wizard Tower: Prototype Project Document

Working title. Browser game, TypeScript, mobile-first. Draft v0.2, December 10, 2026.

Version history:

- v0.1 initial prototype
- v0.2 modifier pool reworked: every modifier changes only its own slot, 42 definitions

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
2. Receive the starting number deck (14 cards) and the starting modifier deck (10 random instances).
3. A popup shows the element, the starting modifier deck, the number-deck summary and the run's seed. Start begins play; Re-roll starts a new seed with the same element, which rolls a new modifier deck and first enemy. The player has three Re-rolls before the first cast.

### Number deck

The starting number deck has two copies of each value from 1 to 7: 14 cards. Number cards are never upgraded and have no type or suit. The shop can add a high number card (6 to 9) or remove the lowest number card. The number deck must keep at least **five** cards, because a cast always draws five.

### Modifier deck and levels

The starting modifier deck has 10 level-1 instances, each a distinct definition drawn from the 42-card pool by the run's seed. The 10-card size still allows two full casts before the first reshuffle. The shop adds and removes copies as usual, so duplicates only enter after a purchase. The roll is shown before the first cast, and Re-roll is capped at three so the start screen cannot be used to fish for a much stronger deck.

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

1. **Effective number.** Start with the number card's value. A stage rule such as half value above a threshold or even halved changes it before modifiers, and chaos lowers one seeded slot's number by 4. Mimic, the one modifier that rewrites a number, then makes the slot count as the hand's highest number (at half value if the rule applies to it).
2. **Slot effects.** For each slot, resolve the assigned modifier. A modifier only ever changes the damage of its own slot, and slots do not read each other's modifiers or damage. A conditional modifier that does not activate leaves the slot with its number value, not zero. Slot boss rules can seal the modifier (sealed slot, disruption), cap its multiplier (Iron Will) or block the slot's damage after the modifier resolves (Ancient Ward).
3. **Hand and neighbor conditions.** Conditions that compare the five numbers use the five **base** number values from the hand, before modifiers. Mimic only changes the slot it is on. Neighbor conditions use the base numbers of the neighboring slots. Stage and run counts (the enemy's HP, the casts made, the deck sizes and the run's gold) are read as they are when the cast starts.
4. **Slot sum.** Add the five slot damage values. Shadow Veil then zeroes the highest-damage slot, and Punishment takes 10 from slots whose number repeats. Scores are whole numbers: floor after every multiplication.
5. **Element.** Apply the chosen element's cast-level effect once to the combined total. A silenced element does nothing.
6. **Boss rule.** Apply the cast-total rules in their fixed order: armor, half first cast, reflection, fortified, enrage, last stand, arcane barrier, unstable magic. Sealed slot, half value, even halved, chaos, disruption, ancient ward, iron will, shadow veil and punishment are applied in the slot steps.
7. **Stage bookkeeping.** Add the damage, update casts remaining, determine clear or fail, pay gold on a clear, apply regeneration or blood pact when the stage continues, and open the shop.

There is no channel-size multiplier and no backfire. The five-slot structure is the whole attack.

### Elements

| Element | Identity | Numbers |
| --- | --- | --- |
| Fire | **Burn:** each cast adds a burn stack, and later casts gain bonus damage per stack | +25 cast damage, +16 per burn stack, then gain a burn stack |
| Ice | **Rhythm:** every 2nd cast is frozen and scores a large multiplier | +15 cast damage, 2nd cast ×2.5 (applied after the +15) |
| Lightning | **Surge:** a chance to double the cast, plus a bonus on varied hands | +24 cast damage, 30% chance of ×2, +15 if the five-number hand has at least three distinct values |
| Earth | **Reserves:** a consistency effect that rewards low numbers | +20 cast damage, +20 for each number card of value 1, 2 or 3 in the hand |

The element is applied once per cast to the five-slot total, not once per slot. A boss rule can silence the element.

### Modifier roster (42 definitions)

Every modifier changes only the damage of its own slot. Level values are in brackets. `{v}` in an effect is the value for the instance's current level. Definitions are data, and the 42 cards enter the run through the starting roll and the shop; only the ten starting instances are owned at the start.

**Direct damage and number manipulation**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Amplify** | +6 damage | +9 | +12 |
| **Pierce** | ×2 slot damage | ×2.5 | ×3 |
| **Mimic** | Counts as the hand's highest number, +2 | +4 | +6 |
| **High Roller** | +10 if the number is 6 or higher | +16 | +22 |
| **Underdog** | +14 if the number is 1 or 2 | +20 | +26 |
| **Odd Spark** | +6 if the number is odd | +9 | +12 |
| **Even Keel** | +6 if the number is even | +9 | +12 |
| **Precision** | ×4 if the number is exactly 4 | ×5 | ×6 |
| **Critical** | 35% chance of ×4 slot damage | 40% chance of ×4 | 45% chance of ×5 |
| **Jackpot** | 15% chance of ×8 slot damage | 20% chance of ×8 | 25% chance of ×10 |
| **Spread** | +2 per point between the hand's highest and lowest number | +3 | +4 |
| **Heft** | +4 per number of 6 or higher in the hand | +6 | +8 |

**Slot position and neighbors**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Opener** | +12 in slot 1 | +18 | +24 |
| **Center Stage** | +8 in slot 3 | +12 | +16 |
| **Crescendo** | +12 in slot 4 or 5 | +18 | +24 |
| **Climb** | +2 for each step of the slot's position (slot 5 counts five times) | +3 | +4 |
| **Homecoming** | +16 if the number equals its slot number (1 to 5) | +24 | +32 |
| **Momentum** | +10 if this number is higher than the previous slot's | +15 | +20 |
| **Backbeat** | +10 if this number is lower than the previous slot's | +15 | +20 |
| **Sequence** | +15 if this number is exactly 1 higher than the previous slot's | +22 | +30 |
| **Mirror** | +60 if this number matches the mirrored slot (1↔5, 2↔4; slot 3 never) | +90 | +120 |
| **Complement** | +18 if this number and the previous slot's number add up to 8 | +27 | +36 |
| **Doublet** | +24 if an adjacent slot has the same number | +36 | +48 |
| **Cluster** | +12 if this number and its neighbors average 5 or more | +18 | +24 |
| **Contrast** | +2 per point of difference from the previous slot's number | +3 | +4 |

**Hand pattern and cast timing**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Pair Bond** | +10 if another slot has the same number | +15 | +20 |
| **Lone Wolf** | +10 if no other slot has the same number | +15 | +20 |
| **Apex** | +12 if tied for the highest number | +18 | +24 |
| **Bedrock** | +12 if tied for the lowest number | +18 | +24 |
| **Ladder** | +8 if either adjacent slot differs by exactly 1 (once) | +12 | +16 |
| **Exact Pair** | +16 if this number appears exactly twice | +24 | +32 |
| **Spectrum** | +23 if all five numbers are different | +34 | +46 |
| **Straight** | +12 if the hand has three consecutive values (in any order) | +18 | +24 |
| **Overtake** | +10 if this number is above the hand average | +15 | +20 |
| **Pulse** | +18 on every 2nd cast of a stage | +27 | +36 |
| **Triad** | +30 on every 3rd cast of a stage | +45 | +60 |
| **Warmup** | +4 per cast already made in this stage | +5 | +6 |

**Stage and deck state**

| Modifier | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| **Finisher** | +21 if the enemy has less than half its HP left | +31 | +40 |
| **Ambush** | +14 while the enemy has at least half its HP left | +20 | +26 |
| **Austerity** | +2 per modifier card below 12 in your deck | +3 | +4 |
| **Pared Down** | +2 per number card below 16 in your deck | +3 | +4 |
| **Hoard** | +2 per 10 gold held | +3 | +4 |

Rules for the roster:

- A modifier changes only the damage of its own slot. It may read its number, the hand's numbers, its position, its neighbors' numbers and the stage or run facts above, but never another slot's modifier or damage.
- A condition that is not met never erases the slot's number damage.
- Chance modifiers use the seeded RNG.
- Each slot has one modifier with one effect, so a multiplier only multiplies the slot's number. That is why the multipliers are large (Pierce ×2 to ×3, Precision ×4 to ×6) and why they want the highest number in the hand.
- Per-count modifiers (Spread, Heft, Climb, Contrast, Warmup, Austerity, Pared Down, Hoard) add their value once for every unit counted. A count of zero adds nothing, and the card shows as inactive.
- Austerity and Pared Down count the cards the run owns (both piles plus the hand). Hoard counts the run's gold, which is passed in with the cast.
- Finisher and Ambush split on exactly half the enemy's HP, so one of them always fires.
- "Highest", "lowest", "same" and "unique" use the five base numbers drawn for the cast.
- Tied highest and tied lowest bonuses apply to every tied slot.
- Edge slots have fewer neighbors. Slot 1 has no previous slot, so Momentum, Backbeat, Sequence, Complement and Contrast cannot activate there. Ladder, Doublet and Cluster use only the neighbors that exist, and Cluster averages the numbers it has.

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

The boss-rule pool has nineteen rules; the boss stage rolls one of them. Silenced Element is defined in the code but left out of the pool for now. The numbers below are the current placeholders from `data/stages/bosses.ts`.

**Number rules (before modifiers):**

- **Half value above (3):** number cards above the threshold count as half value (rounded down) before their modifier is applied.
- **Even halved:** even number cards count as half value (rounded down).
- **Chaos (4):** one seeded slot's number loses 4, never below 0, on every cast. The preview predicts the same slot.

**Slot rules:**

- **Sealed slot (slot 1):** the modifier in slot 1 does not activate, but the slot still deals its number's base damage.
- **Ancient Ward (slot 1):** slot 1 deals no damage, but its modifier still activates. Its damage is removed after the modifier resolves, so effects that count active modifiers, such as Blood Pact, still count it.
- **Disruption:** one seeded slot's modifier is disabled on every cast; the slot keeps its number damage. The preview predicts the same slot.
- **Iron Will (×1.5):** a slot's cumulative modifier multiplier is capped at ×1.5.
- **Punishment (−10):** a number that appears more than once in the hand loses 10 damage in every slot that holds it. A number that appears once is untouched.
- **Shadow Veil:** after modifiers, the highest-damage slot deals no damage. The leftmost slot wins ties.

**Element and cast-total rules (after the slot sum):**

- **Silenced element (not in the pool for now):** the element's cast-level effect does not trigger. It won 0% of fights against every element with the starting decks, so it is not rolled until it is reworked.
- **Arcane Barrier (50%):** the damage the element contributed is reduced by 50%, rounded down. Slot damage is untouched.
- **Armor (20):** every cast loses 20 damage, never below 0. No modifier reduces this loss.
- **Half first cast:** the first cast of the stage deals half damage.
- **Fortified (15%):** every cast loses 15% of its total, rounded down.
- **Enrage (10% per cast, cap 50%):** each cast after the first adds 10 percentage points of resistance, up to 50%.
- **Last Stand (above 50% HP, 30%):** while the boss is above half its starting HP, casts deal 30% less damage.
- **Unstable Magic (every 3rd cast ×2, others ×0.65):** every third cast doubles; the other casts are weakened to 65%. Both are rounded down.
- **Reflection (10):** every duplicate number after its first copy removes 10 from the cast total.

**Post-cast rules:**

- **Regeneration (30):** the boss heals 30 HP after every cast that does not end the stage.
- **Blood Pact (10):** the boss heals 10 HP for every modifier that activated in a cast that did not end the stage. The heal cannot reduce the damage already dealt below 0.

Cast-total rules apply in the fixed order listed in `resolveCast`: armor, half first cast, reflection, fortified, enrage, last stand, arcane barrier, unstable magic.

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
- Slot 3: 4 × 2 = 8
- Slot 4: 2 + 14 = 16
- Slot 5: 5 + 12 = 17
- Slots total: 70
- Fire: +25 = **95**, then gain a burn stack.

**Cast 2** (one burn stack). Numbers `1, 1, 8, 3, 6`; modifiers in slot order `Underdog, Pair Bond, High Roller, Amplify, Pierce`.

- Slot 1: 1 + 14 = 15
- Slot 2: 1 + 10 (another slot has a 1) = 11
- Slot 3: 8 + 10 = 18
- Slot 4: 3 + 6 = 9
- Slot 5: 6 × 2 = 12
- Slots total: 65
- Fire: +25 + 16 for one burn stack = **106**, then gain a second stack.

**Order test.** Swap Underdog and Crescendo in cast 1: slot 4 becomes 2 + 12 = 14 and slot 5 becomes 5 with Underdog inactive = 5. Slots total 56, Fire adds 25, so the cast scores **81**. This proves the modifier assignment changes the result.

**Sealed slot test.** Seal slot 1 in cast 1; High Roller does not activate and slot 1 is 6. Slots total 60, so the cast scores **85**.

**Half value above 5 test.** In cast 1, the numbers become 3, 3, 4, 2, 5. High Roller no longer sees a 6, so slot 1 is 3, and Amplify adds to the 3 in slot 2. Slots total 53 (3, 9, 8, 16, 17), so the cast scores **78**.

## 4. Prototype scope

**In scope**

- 4 elements, 42 modifier definitions with three levels each, and 8 bosses with 20 boss rules
- Number deck of 14 cards (two each of 1 to 7), no Unstable cards
- Modifier deck of 10 random starter instances (ten distinct level-1 definitions)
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

The stage screen is built for a portrait phone and must fit on one screen without scrolling the page, except on a very short screen (600px tall or less, such as a phone on its side), where the stage screen scrolls so Finalize stays reachable. From top to bottom:

- **Player panel (one row):** the chosen element's icon and the game's title, with the menu button at the other end (the color theme, the run's seed, Sound on/off, Music on/off with a volume slider, and Abandon run). Gold is on the shop's Buy tab.
- **Tab section:** three flat tabs, each an icon with a word, over one content area that takes the remaining height:
  - *Combat log:* the newest 30 lines of the log, newest at the bottom.
  - *Enemy view:* one card with the enemy image filling it, the enemy's name and the round and stage over the top of the image, and its HP bar, the stage's rule (or "No stage rule") and its HP as numbers along the bottom. The header and the bottom row have panel-colored backgrounds that fade into the image instead of meeting it with a line.
  - *Decks:* the chosen element, then both owned decks as cards: one number card per value (the same card as in the cast hand) with its number of copies under it, and one row per owned modifier instance, with a card on the left (level, icon) and its name and current effect on the right.
- **Cast panel:** the casts left as filled circles; the five fixed number cards as Roman numerals; the modifier assigned to each number under it (level, icon, name and the slot's projected damage, greyed out when its condition does not fire; a chance modifier is not greyed, because its chance is left out of the projection); and the projected cast card with the slot total plus the element's bonus, the projected total, a note that chance effects are not included, and **Finalize Cast** at the bottom of the card.

The Enemy tab is the default. After a finalize and when a stage starts, the view returns to the Enemy tab. Tapping a modifier selects it (its column lights up, the other numbers dim, and a bubble says what it does); tapping another modifier swaps the two, so a swap is two taps. The number cards never move. The selected tab is not saved.

**Cast animation**

When a cast is finalized, the Enemy tab plays it. The enemy picture shows the running damage total as a big number that pops at each step (each slot, then the element and boss adjustments, with a line saying what changed it). Then the enemy shakes and its HP meter drains by the damage dealt. While the slots are added up, the columns of the cast hand glow one after another from left to right, each one flaring up as its slot is scored; once the damage is totaled (when the enemy is hit), all the glowing columns fade out at the same time. The whole animation takes about three seconds. The screen stays on the stage until it ends, even when the cast clears the stage or ends the run. The cast panel and Finalize are off while it plays, and a tap anywhere skips it. For players who prefer reduced motion the animation is off completely. Each step has a sound that rises in pitch, and the hit, a cleared stage and a lost run have their own. The combat log always has every step as text.

**Audio**

Sound effects are synthesized with the Web Audio API and cover the main actions (a rising step per cast step, the hit, a cleared stage, a lost run, taps, coins and placing a card). Background music is four short bundled loops — title/pick, stage, boss and shop — and the loop crossfades when the screen changes; while a cast animation plays, the stage keeps its music until the animation ends. The menu has a separate Music switch and a volume slider, stored apart from the sound switch, so a player can keep the effects while muting the music, or the reverse. Browsers start audio only after a tap, so nothing is heard until the player first taps the screen.

**Other screens**

- **Pick:** the four elements in one row, each a big icon over its name in the element's color. Tapping one selects it and shows its description under the row, and a Choose button pinned at the bottom starts the run. A popup then shows the starting modifier deck, the number-deck summary, the run's seed, and Start and Re-roll (three at most).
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
- **StageRule:** one of the twenty boss rules (nineteen are in the pool).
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

- **Slot multipliers are small unless they are large.** A slot's multiplier only sees that slot's number (9 at most), so the multiplier cards are tuned big (Pierce ×2 to ×3, Jackpot up to ×10). Check that they do not outrun the flat cards once the number deck drifts toward 8s and 9s. Keep cast-level multipliers rare and check the simulator's median and high-roll damage.
- **Always-on cards.** Position cards, Apex, Bedrock, Lone Wolf and Overtake effectively always fire, because the player picks the slot or the hand always has a highest and lowest number. They are the strongest cards in the pool, so watch whether runs get too easy.
- **Build-around cards start weak.** Austerity, Pared Down and Hoard pay little at the start and more as the player thins a deck or saves gold. The simulator's bot values Hoard by the gold it holds, but it plays no long-term plan.
- **Hand-pattern modifiers can be dead.** Conditions such as Exact Pair or Spectrum depend on a random five-card hand. The base number value keeps a dead modifier from erasing the slot, but the card can still feel weak. The simulator should track each modifier's contribution.
- **Modifier deck size trades consistency for variety.** A 10-card deck draws each starting card in about half of the casts. Buying more modifiers dilutes the good ones. The shop's removal offer and the five-card minimum are the control knobs.
- **Upgrade pricing.** Upgrading a specific copy is strong but does not widen the deck; buying a new modifier widens it. The 25/40 prices are placeholders and need a human playtest.
- **Element balance.** The element applies once to a five-slot total, so Ice's ×3 and Fire's stack scaling were authored for the old formula. The numbers are placeholders until the simulator has been run on the new scoring path.
- **No free growth.** The shop is the only way to improve either deck, and a stage pays 15 gold plus 5 per unused cast. A run that cannot afford a useful offer is stuck with its starting cards.
- **Boss rule strength.** The nineteen rules in the pool are not equally hard: Armor and Silenced element hit slot-heavy and element-reliant builds differently, Regeneration, Enrage and Last Stand punish slow decks, and Shadow Veil, Iron Will and Ancient Ward blunt single-slot stacking. Every boss shares the same numbers for now, so the rolled rule is the main difficulty swing.
- **Touch assignment.** Rearranging five modifiers on a narrow screen must stay a two-tap operation. Drag-and-drop is not required.
- **Text prototype limits.** A text-heavy UI can hide feel problems that animation would fix, and the reverse.

## 9. Decisions and rejected ideas

- **Channel deck with Unstable cards:** removed in v0.2. The push-your-luck channel was replaced by five fixed number slots and a modifier-assignment decision.
- **Permanent loadout:** removed. Modifiers are drawn each cast, so a card is not permanently stuck in one slot.
- **Items:** removed as a category. Useful item effects were folded into modifier definitions (Amplify, Pulse and so on).
- **Loadout slot unlocks:** removed. All five slots exist from the start.
- **Backfire and Unstable tolerance:** removed. A conditional modifier that misses only loses its bonus; it never zeroes the cast.
- **Channel-size multiplier:** removed. The five-slot sum replaces the power × multiplier model.
- **Pairing numbers and modifiers:** chosen. The number order is fixed and the player moves modifiers, so assignment is the core decision.
- **Modifier levels:** chosen over permanent upgrades. Each owned copy has its own level, and the shop upgrades one copy.
- **Slot-only modifiers:** chosen in v0.2. A modifier changes only the damage of its own slot: no running-total multipliers, no effects on other slots' numbers, and no cast-level effects such as armor. Slots are then independent, so the preview is exact per slot and assignment is a plain matching problem. This removed Armorbreaker, Reforge, Chain Reaction, Steady, Triplicate, Conduit, Resonance and First Blood, and added Mimic, Spread, Heft, Climb, Homecoming, Complement, Doublet, Cluster, Contrast, Straight, Warmup, Finisher, Ambush, Austerity, Pared Down and Hoard.
- **Starting modifier deck:** 10 distinct level-1 definitions rolled from the 42-card pool by the run seed. Chosen so Re-roll on the start screen changes the deck and runs open differently. The roll is capped at three Re-rolls so it cannot be fished for. The simulator shows the random deck is weaker than the old fixed five (smart bot, 30 seeds, average stages: fire 3.0→2.5, ice 8.3→6.1, lightning 5.1→4.0, earth 2.1→2.0), so enemy tuning may need a small pass.
- **Five-card minimum per deck:** chosen so a full cast can always be dealt. Removing cards is allowed only while the deck stays above the minimum.
- **Seeded randomness:** all randomness goes through a seeded generator, so runs, chance modifiers and tests are repeatable.
- **Saving:** the whole game state is saved after every action while a run is in progress. The save format is version 3 and old version-2 saves are rejected safely. A version-3 save that holds a modifier removed in v0.2 is rejected the same way, so that run starts fresh.
- **Music:** four generated loops (title, stage, boss, shop) bundled as small files and played through Web Audio, with a separate switch and volume. Chosen so the repository needs no licensed music but the music can still be replaced file by file.
- **Project name:** Wizard Tower. The save, sound and music keys use the `wizard-tower:` prefix.
- **Element and boss-rule tuning pass (partly verified):** from the first balance runs (60 seeds, 4 elements, 5 play styles): Fire +8 → +16 per burn stack, Ice ×3 → ×2.5, Earth +5 → +20 per low number, Last Stand 50% → 30% reduction, Chaos 2 → 4, Punishment +5/−5 → +0/−10, Fortified 10% → 15%, Reflection 5 → 10, Unstable Magic weak casts ×0.75 → ×0.65, Half Value Above threshold 5 → 3. The first runs showed ice far ahead (7.9 stages average against earth's 2.2), earth nearly unplayable, Last Stand and Silenced Element as near-automatic losses (0% wins at the first boss), and Punishment as a net buff. The first round left Fire and Earth far behind Ice and Lightning (first-boss wins of 60% and 57%, and only 25% and 10% of runs reaching 6+ stages), because their bonuses are flat and do not grow with shop upgrades. Raising them again settled it: with Fire +16, Ice ×2.5 and Earth +16 the smart style cleared 7.9 stages with Ice and Lightning, 6.6 with Fire and 6.0 with Earth (60 seeds, about ±0.4 each), and 43–60% of runs reached 6+ stages. A later run with the retuned bosses and modifiers still had Earth at 6.3 stages against about 8 for the others, so Earth went to +20 (not yet re-run). A bot bug that kept Lightning from ever shopping was fixed along the way: its valuation let one dice roll decide every comparison. The boss-rule numbers were then tuned in the simulator's `bosses` mode (starting decks, 60 seeds) until the rules cost between about 4 and 39 points of power, instead of splitting into a hard group and a trivial one. Chaos (capped by how small a number is) and Iron Will (it only caps modifier multipliers, which starting decks barely have) cannot be judged that way and keep their numbers. Silenced Element was taken out of the pool for now (it won 0% of fights against every element, and silencing only the first two casts still looked too harsh); the rule stays defined in the code. Five weak modifiers were raised so each adds about 8–9 damage per draw instead of 2–6 (level 1; later levels scale the same way): Mirror +15 → +60, Spectrum +15 → +23, Pulse +10 → +18, Triad +20 → +30 and Finisher +14 → +21.

## 10. Open questions

- Are the 42 modifier definitions the right pool, or should the always-on cards be trimmed and the weak ones lifted after the simulator runs?
- Is the 10-card starting modifier deck the right size, is the three-Re-roll budget right, and are the upgrade prices (25/40) right?
- Do the new element numbers hold up once the simulator runs with five-slot scoring?
- Should a cast-total multiplier cap return as a specific boss rule, or stay removed?
- Does the shop need a way to sell a modifier, or is paid removal enough?
- Should the projected total show a chance-adjusted range instead of a no-chance lower base?
