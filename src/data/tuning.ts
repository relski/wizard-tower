// Tuning numbers for the dual-deck prototype. Everything here is a starting value for playtests
// and the balance simulator; the engine reads them and never hard-codes its own numbers.

// a cast always draws this many number cards and this many modifier cards
export const CAST_SIZE = 5;

// neither deck may ever go below a full cast
export const MIN_DECK_SIZE = CAST_SIZE;

export const MODIFIER_LEVELS = 3;
export const MAX_MODIFIER_LEVEL = MODIFIER_LEVELS;

// gold for clearing a stage: a flat amount plus a bonus for every cast left over
export const STAGE_CLEAR_GOLD = 15;
export const UNUSED_CAST_GOLD = 5;

// shop prices
export const MODIFIER_PRICE = 20;        // a new modifier instance
export const ADD_NUMBER_PRICE = 20;      // a high number card for the number deck
export const REMOVE_LOWEST_PRICE = 15;   // remove the lowest number card
export const REMOVE_MODIFIER_PRICE = 10; // remove one owned modifier instance
// upgrading a modifier from level 1 to 2, then from level 2 to 3
export const UPGRADE_PRICES = [25, 40] as const;

// values the shop can add to the number deck as a new number card
export const NUMBER_CARD_VALUES = [6, 7, 8, 9] as const;
