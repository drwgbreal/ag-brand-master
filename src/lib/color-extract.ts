import { approximateColorName, rgbToHex, type RGB } from "./color-utils";

export interface ExtractedSwatch {
  hex: string;
  name: string;
}

/**
 * Client-side HTML5 <canvas> pixel quantization using k-means clustering.
 * Requires CORS headers on the image host (configured on Supabase `ag-assets`).
 */
export async function extractPaletteFromImageUrl(
  imageUrl: string,
  count = 5
): Promise<ExtractedSwatch[]> {
  const img = await loadCorsImage(imageUrl);

  const canvas = document.createElement("canvas");
  const size = 80;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Unable to initialize canvas context.");

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const pixels: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 200) continue;
    pixels.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
  }

  if (pixels.length === 0) {
    throw new Error("Image has no opaque pixels to sample.");
  }

  const k = Math.min(count, pixels.length);
  // Spread initial centroids evenly across sorted luminance pixels
  const sorted = [...pixels].sort(
    (a, b) => a.r + a.g + a.b - (b.r + b.g + b.b)
  );
  const centroids: RGB[] = Array.from({ length: k }, (_, i) => {
    const idx = Math.floor(((i + 0.5) / k) * sorted.length);
    return { ...sorted[idx] };
  });

  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: k }, () => ({ r: 0, g: 0, b: 0, n: 0 }));

    for (const p of pixels) {
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d =
          (p.r - centroids[c].r) ** 2 +
          (p.g - centroids[c].g) ** 2 +
          (p.b - centroids[c].b) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      sums[best].r += p.r;
      sums[best].g += p.g;
      sums[best].b += p.b;
      sums[best].n += 1;
    }

    for (let c = 0; c < k; c++) {
      if (sums[c].n > 0) {
        centroids[c] = {
          r: Math.round(sums[c].r / sums[c].n),
          g: Math.round(sums[c].g / sums[c].n),
          b: Math.round(sums[c].b / sums[c].n),
        };
      }
    }
  }

  const seen = new Set<string>();
  const results: ExtractedSwatch[] = [];
  for (const c of centroids) {
    const hex = rgbToHex(c);
    if (seen.has(hex)) continue;
    seen.add(hex);
    results.push({ hex, name: approximateColorName(hex) });
  }
  return results;
}

function loadCorsImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          "Could not read image pixels. Ensure the image is stored in ag-assets with CORS enabled."
        )
      );
    // Cache-bust only for http(s) URLs so fresh CORS headers are returned.
    if (/^https?:\/\//i.test(url)) {
      const sep = url.includes("?") ? "&" : "?";
      img.src = `${url}${sep}ag_cors=1`;
    } else {
      img.src = url;
    }
  });
}
