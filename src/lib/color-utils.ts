export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface CMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

export function normalizeHex(input: string): string {
  let clean = input.trim().replace(/[^0-9a-fA-F]/g, "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (clean.length !== 6) return "#CCCED2";
  return `#${clean.toUpperCase()}`;
}

export function isValidHex(input: string): boolean {
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input.trim());
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (h >= 0 && h < 60) [rn, gn, bn] = [c, x, 0];
  else if (h < 120) [rn, gn, bn] = [x, c, 0];
  else if (h < 180) [rn, gn, bn] = [0, c, x];
  else if (h < 240) [rn, gn, bn] = [0, x, c];
  else if (h < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];

  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
  };
}

export function rgbToCmyk({ r, g, b }: RGB): CMYK {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex));
}

export function hslToHex(hsl: HSL): string {
  return rgbToHex(hslToRgb(hsl));
}

export function hexToCmyk(hex: string): CMYK {
  return rgbToCmyk(hexToRgb(hex));
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

export type WcagRating = "AAA" | "AA" | "AA Large" | "Fail";

export function getWcagRating(ratio: number): WcagRating {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

export function getReadableTextColor(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.45 ? "#18181B" : "#FFFFFF";
}

const NAMED_PALETTE: { name: string; hex: string }[] = [
  { name: "Obsidian", hex: "#18181B" },
  { name: "Charcoal", hex: "#33353A" },
  { name: "Slate", hex: "#64748B" },
  { name: "Stone", hex: "#78716C" },
  { name: "Warm Grey", hex: "#A8A29E" },
  { name: "Cool Grey", hex: "#CCCED2" },
  { name: "Cloud", hex: "#E4E4E7" },
  { name: "Alabaster", hex: "#F4F4F5" },
  { name: "Ivory", hex: "#FAF8F5" },
  { name: "Sand", hex: "#D6C6AE" },
  { name: "Oatmeal", hex: "#C8B8A2" },
  { name: "Terracotta", hex: "#C06C4A" },
  { name: "Rust", hex: "#9A3412" },
  { name: "Sienna", hex: "#7C2D12" },
  { name: "Crimson", hex: "#B91C1C" },
  { name: "Blush", hex: "#E8B4B8" },
  { name: "Amber", hex: "#D97706" },
  { name: "Ochre", hex: "#B45309" },
  { name: "Champagne", hex: "#F3E5AB" },
  { name: "Olive", hex: "#65704A" },
  { name: "Sage", hex: "#9CAF88" },
  { name: "Forest", hex: "#1E3A2F" },
  { name: "Emerald", hex: "#047857" },
  { name: "Teal", hex: "#0F766E" },
  { name: "Cerulean", hex: "#0284C7" },
  { name: "Cobalt", hex: "#1D4ED8" },
  { name: "Midnight", hex: "#1E293B" },
  { name: "Indigo", hex: "#3730A3" },
  { name: "Lavender", hex: "#C4B5FD" },
  { name: "Plum", hex: "#581C87" },
];

export function approximateColorName(hex: string): string {
  const target = hexToRgb(hex);
  let bestName = "Custom";
  let bestDist = Infinity;

  for (const item of NAMED_PALETTE) {
    const c = hexToRgb(item.hex);
    const dist =
      (target.r - c.r) ** 2 + (target.g - c.g) ** 2 + (target.b - c.b) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      bestName = item.name;
    }
  }
  return bestName;
}
