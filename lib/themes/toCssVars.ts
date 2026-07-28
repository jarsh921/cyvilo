import type { CSSProperties } from "react";
import type { ThemeDefinition } from "./registry";

/**
 * Builds the inline CSS custom properties a tenant page's fonts/palette/
 * radius/corner-style ultimately read from. The page's own accent_color
 * (photo-derived, or manually overridden in the dashboard) always wins
 * over the theme's default accent. scrimRgb/inkRgb/onAccent are precomputed
 * per theme (not derived from the live accent override) so light and dark
 * themes each get a correctly contrasted scrim, translucent borders, and
 * on-accent text color.
 */
export function themeStyleVars(
  theme: ThemeDefinition,
  accentColor: string
): CSSProperties {
  return {
    "--font-display": theme.fonts.display,
    "--font-body": theme.fonts.body,
    "--font-mono": theme.fonts.mono,
    "--font-script": theme.fonts.script ?? theme.fonts.body,
    "--bg": theme.palette.bg,
    "--surface": theme.palette.surface,
    "--ink": theme.palette.ink,
    "--muted": theme.palette.muted,
    "--accent": accentColor || theme.palette.accent,
    "--accent-soft": theme.palette.accentSoft,
    "--line": theme.palette.line,
    "--line-strong": theme.palette.lineStrong,
    "--scrim-rgb": theme.scrimRgb,
    "--ink-rgb": theme.inkRgb,
    "--on-accent": theme.onAccent,
    "--radius": `${theme.radius}px`,
    "--tt-name": theme.nameCase === "normal" ? "none" : "uppercase",
    colorScheme: theme.mode,
  } as CSSProperties;
}
