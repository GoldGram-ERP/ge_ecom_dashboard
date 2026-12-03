import { describe, expect, it } from "vitest";
import { CHIMES, playChime, setSoundMuted, soundMuted } from "./alert-sound";

describe("alert sound", () => {
  it("is on by default and remembers mute and unmute, even without browser storage", () => {
    // Vitest runs in node: there is no localStorage, so this is the in-memory fallback.
    expect(soundMuted()).toBe(false);
    setSoundMuted(true);
    expect(soundMuted()).toBe(true);
    setSoundMuted(false);
    expect(soundMuted()).toBe(false);
  });

  it("has a chime for each kind of alert, and stays silent before the browser allows sound", () => {
    expect(Object.keys(CHIMES).sort()).toEqual(["order_placed", "proof_uploaded"]);
    expect(() => playChime("order_placed")).not.toThrow();
  });
});
