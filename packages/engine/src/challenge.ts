const MINUTE = 60_000;

export const PAUSE_OPTIONS_MS = [15 * MINUTE, 30 * MINUTE, 60 * MINUTE, 120 * MINUTE];
export const MAX_PAUSE_MS = 120 * MINUTE;

export interface Challenge {
  /** How long the page must stay in view before the text appears. */
  waitMs: number;
  /** Groups of five characters separated by spaces. The spaces don't have to be typed. */
  text: string;
}

// Lookalikes (0/O, 1/l/I) are left out so a failed attempt is a typo, not a misreading.
const CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
// From the fifth pause of the day on, the challenge stays at a 16 min wait and 120 characters.
const MAX_LEVEL = 4;

/** Each pause already taken today doubles the wait and adds 20 characters. */
export function newChallenge(pausesToday: number, random: () => number = Math.random): Challenge {
  const level = Math.min(Math.max(pausesToday, 0), MAX_LEVEL);
  const length = 40 + 20 * level;
  let text = "";
  for (let i = 0; i < length; i++) {
    if (i > 0 && i % 5 === 0) text += " ";
    text += CHARS[Math.floor(random() * CHARS.length)];
  }
  return { waitMs: MINUTE * 2 ** level, text };
}

export type TypingResult = "typing" | "typo" | "done";

export function checkTyping(challenge: Challenge, input: string): TypingResult {
  const expected = challenge.text.replaceAll(" ", "");
  const typed = input.replaceAll(" ", "");
  if (typed === expected) return "done";
  return expected.startsWith(typed) ? "typing" : "typo";
}

/** Pauses taken since `since`. A pause of several targets at once has one time and counts once. */
export function pausesSince(pauseTimes: readonly number[], since: number): number {
  return new Set(pauseTimes.filter((t) => t >= since)).size;
}
