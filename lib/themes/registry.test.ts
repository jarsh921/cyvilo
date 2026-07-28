import { describe, expect, it } from "vitest";
import { THEMES, DEFAULT_THEME_ID, getTheme, isValidThemeId } from "./registry";

describe("theme registry", () => {
  it("has at least 20 themes and every id is unique", () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(20);
    const ids = THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("DEFAULT_THEME_ID refers to a real theme", () => {
    expect(THEMES.some((t) => t.id === DEFAULT_THEME_ID)).toBe(true);
  });

  it("getTheme returns the matching theme for a known id", () => {
    const known = THEMES[3].id;
    expect(getTheme(known).id).toBe(known);
  });

  it("getTheme falls back to the default theme for an unknown id", () => {
    expect(getTheme("not-a-real-theme").id).toBe(DEFAULT_THEME_ID);
  });
  it("getTheme falls back to the default theme for null/undefined", () => {
    expect(getTheme(null).id).toBe(DEFAULT_THEME_ID);
    expect(getTheme(undefined).id).toBe(DEFAULT_THEME_ID);
  });

  it("isValidThemeId is true for every real theme id", () => {
    for (const t of THEMES) {
      expect(isValidThemeId(t.id)).toBe(true);
    }
  });
  it("isValidThemeId is false for a made-up id", () => {
    expect(isValidThemeId("not-a-real-theme")).toBe(false);
  });
});
