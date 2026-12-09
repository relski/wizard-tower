// Roman numerals for the number cards of the cast hand. Values run 1 to 9 today; anything the
// symbols below cannot write (zero, negatives, 40 and up) falls back to plain digits.

const NUMERALS: readonly (readonly [number, string])[] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export function toRoman(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 39) {
    return String(value);
  }

  let rest = value;
  let result = "";

  for (const [size, symbol] of NUMERALS) {
    while (rest >= size) {
      result += symbol;
      rest -= size;
    }
  }

  return result;
}
