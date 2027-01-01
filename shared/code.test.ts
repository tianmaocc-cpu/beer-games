import { describe, expect, it } from "vitest";
import {
  formatRoomCode,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  phoneticForCode,
} from "./code.ts";
import { ROOM_CODE_LENGTH } from "./constants.ts";

describe("room code / 暗号", () => {
  it("normalizes case, spaces and dashes", () => {
    expect(normalizeRoomCode("k7-m3")).toBe("K7M3");
    expect(normalizeRoomCode(" k 7 m 3 ")).toBe("K7M3");
  });

  it("drops 0/O/1/I so they cannot sneak into a 暗号", () => {
    expect(normalizeRoomCode("O1I")).toBe("");
    expect(normalizeRoomCode("K7LM")).toBe("K7LM");
  });

  it("accepts generated codes", () => {
    const used = new Set<string>();
    const code = generateRoomCode((c) => used.has(c));
    expect(code).toHaveLength(ROOM_CODE_LENGTH);
    expect(isValidRoomCode(code)).toBe(true);
    expect(formatRoomCode(code).includes(" ")).toBe(true);
    expect(phoneticForCode(code).split("·").length).toBe(ROOM_CODE_LENGTH);
  });

  it("retries until unique", () => {
    const first = generateRoomCode(() => false);
    let calls = 0;
    const second = generateRoomCode((c) => {
      calls += 1;
      return c === first && calls < 3;
    });
    expect(isValidRoomCode(second)).toBe(true);
  });
});
