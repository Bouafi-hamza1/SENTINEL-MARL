import { expect, test } from "vitest";
import { action, pct } from "./data";
test("action convention", () => {
  expect(action(11, 5)).toBe("Isoler · H1");
  expect(action(0, 3)).toBe("Attendre");
});
test("fraction display", () => expect(pct(0.42)).toBe("42 %"));
