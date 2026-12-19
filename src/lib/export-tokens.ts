import type { Block, SwatchBlockContent, TypographyBlockContent } from "@/types/ag";
import { hexToCmyk, hexToHsl, hexToRgb, normalizeHex } from "./color-utils";
import { slugify } from "./slug";

export function generateCssTokens(boardTitle: string, blocks: Block[]): string {
  const swatches = blocks.filter((b) => b.type === "swatch" && !b.is_deleted);
  const typo = blocks.find((b) => b.type === "typography" && !b.is_deleted);
  const lines: string[] = [
    `/* AG! Brand Design Tokens — ${boardTitle} */`,
    `:root {`,
  ];

  swatches.forEach((b, i) => {
    const content = b.content_json as unknown as SwatchBlockContent;
    const tokenName = slugify(content.name || `color-${i + 1}`);
    const hex = normalizeHex(content.hex || "#CCCED2");
    const rgb = hexToRgb(hex);
    lines.push(`  --brand-${tokenName}: ${hex};`);
    lines.push(`  --brand-${tokenName}-rgb: ${rgb.r}, ${rgb.g}, ${rgb.b};`);
  });

  if (typo) {
    const t = typo.content_json as unknown as TypographyBlockContent;
    if (t.headingFont) {
      lines.push(`  --font-heading: "${t.headingFont}", Georgia, serif;`);
    }
    if (t.bodyFont) {
      lines.push(`  --font-body: "${t.bodyFont}", Inter, sans-serif;`);
    }
    if (typeof t.tracking === "number") {
      lines.push(`  --tracking-heading: ${t.tracking}em;`);
    }
    if (typeof t.lineHeight === "number") {
      lines.push(`  --leading-body: ${t.lineHeight};`);
    }
  }

  lines.push(`}`);
  return lines.join("\n");
}

export function generateJsonTokens(boardTitle: string, blocks: Block[]): string {
  const swatches = blocks.filter((b) => b.type === "swatch" && !b.is_deleted);
  const typo = blocks.find((b) => b.type === "typography" && !b.is_deleted);

  const colors: Record<string, unknown> = {};
  swatches.forEach((b, i) => {
    const c = b.content_json as unknown as SwatchBlockContent;
    const key = slugify(c.name || `color-${i + 1}`);
    const hex = normalizeHex(c.hex || "#CCCED2");
    colors[key] = {
      name: c.name || `Color ${i + 1}`,
      hex,
      rgb: hexToRgb(hex),
      hsl: hexToHsl(hex),
      cmyk: hexToCmyk(hex),
    };
  });

  const typography = typo
    ? {
        headingFont: (typo.content_json as unknown as TypographyBlockContent).headingFont,
        bodyFont: (typo.content_json as unknown as TypographyBlockContent).bodyFont,
        tracking: (typo.content_json as unknown as TypographyBlockContent).tracking,
        lineHeight: (typo.content_json as unknown as TypographyBlockContent).lineHeight,
      }
    : null;

  return JSON.stringify(
    {
      brand: boardTitle,
      exportedAt: new Date().toISOString(),
      colors,
      typography,
    },
    null,
    2
  );
}
