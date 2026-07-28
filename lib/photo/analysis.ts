import sharp from "sharp";
import { Vibrant } from "node-vibrant/node";

export interface PhotoAnalysis {
  avgLuminanceLower: number; // 0-1
  scrimOpacityMax: number; // 0.90-0.99
  scrimReachPct: number; // 60-80
  accentColor: string; // hex
}

const DEFAULT_ACCENT = "#c9622b";
const BG_RGB = { r: 14, g: 14, b: 16 }; // matches --bg in globals.css

function lerp(min: number, max: number, t: number) {
  return min + (max - min) * Math.min(1, Math.max(0, t));
}

// WCAG-style relative luminance / contrast ratio, used only to guard
// against picking an accent color too close to the page background.
function relativeLuminance(r: number, g: number, b: number) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(rgbA: [number, number, number], rgbB: { r: number; g: number; b: number }) {
  const lA = relativeLuminance(...rgbA) + 0.05;
  const lB = relativeLuminance(rgbB.r, rgbB.g, rgbB.b) + 0.05;
  return lA > lB ? lA / lB : lB / lA;
}

async function analyzeLuminance(buffer: Buffer): Promise<number> {
  const image = sharp(buffer);
  const { width = 0, height = 0 } = await image.metadata();
  if (!width || !height) return 0.5;

  // Bottom ~32% of the frame -- the band the hero scrim actually has to
  // guarantee legibility over (see .hero__scrim in globals.css).
  const bandHeight = Math.round(height * 0.32);
  const bandTop = height - bandHeight;

  const { data, info } = await image
    .extract({ left: 0, top: bandTop, width, height: bandHeight })
    .resize(40, 40, { fit: "fill" }) // downsample for a fast, stable average
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let sum = 0;
  const pixelCount = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    sum += relativeLuminance(r, g, b);
  }
  return sum / pixelCount;
}

async function extractAccentColor(buffer: Buffer): Promise<string> {
  try {
    const palette = await Vibrant.from(buffer).maxColorCount(24).getPalette();
    const candidate = palette.Vibrant ?? palette.LightVibrant ?? palette.DarkVibrant;
    if (!candidate) return DEFAULT_ACCENT;

    const ratio = contrastRatio(candidate.rgb as [number, number, number], BG_RGB);
    if (ratio < 2.5) return DEFAULT_ACCENT;

    return candidate.hex;
  } catch {
    return DEFAULT_ACCENT;
  }
}

export async function analyzePhoto(buffer: Buffer): Promise<PhotoAnalysis> {
  const [avgLuminanceLower, accentColor] = await Promise.all([
    analyzeLuminance(buffer),
    extractAccentColor(buffer),
  ]);

  return {
    avgLuminanceLower,
    scrimOpacityMax: lerp(0.9, 0.99, avgLuminanceLower),
    scrimReachPct: lerp(60, 80, avgLuminanceLower),
    accentColor,
  };
}
