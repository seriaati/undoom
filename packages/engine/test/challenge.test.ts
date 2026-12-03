import { expect, test } from "vitest";
import { checkTyping, newChallenge, pausesSince } from "../src/challenge.ts";

test("each pause today doubles the wait and adds 20 characters, up to the fifth", () => {
  const sizes = [0, 1, 4, 9].map((n) => {
    const c = newChallenge(n);
    return [c.waitMs / 60_000, c.text.replaceAll(" ", "").length];
  });
  expect(sizes).toEqual([
    [1, 40],
    [2, 60],
    [16, 120],
    [16, 120],
  ]);
});

test("text comes in groups of five", () => {
  expect(newChallenge(0).text).toMatch(/^([a-zA-Z2-9]{5} ){7}[a-zA-Z2-9]{5}$/);
});

test("typing ignores spaces and flags the first wrong character", () => {
  const c = { waitMs: 0, text: "abcde fghij" };
  expect(checkTyping(c, "")).toBe("typing");
  expect(checkTyping(c, "abcdef")).toBe("typing");
  expect(checkTyping(c, "abcdx")).toBe("typo");
  expect(checkTyping(c, "abcde fghij")).toBe("done");
  expect(checkTyping(c, "abcdefghij")).toBe("done");
  expect(checkTyping(c, "ABCDEfghij")).toBe("typo");
});

test("a pause of several targets counts once", () => {
  expect(pausesSince([50, 100, 100, 200], 100)).toBe(2);
});
