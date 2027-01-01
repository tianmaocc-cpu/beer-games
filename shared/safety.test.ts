import { describe, expect, it } from "vitest";
import { GAME_IDS, GAME_RULES, SAFETY_COPY } from "./constants.ts";

describe("safety copy", () => {
  it("covers every game and forbids hard-drinking language", () => {
    expect(GAME_IDS.every((id) => GAME_RULES[id].length >= 3)).toBe(true);
    const blob = `${SAFETY_COPY.body}${SAFETY_COPY.details.join("")}${Object.values(GAME_RULES).flat().join("")}`;
    expect(blob).not.toMatch(/喝光|干杯/);
    expect(SAFETY_COPY.body).toMatch(/过/);
    expect(SAFETY_COPY.body).toMatch(/适量/);
  });
});
