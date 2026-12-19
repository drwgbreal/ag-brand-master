/**
 * Sanitizes uploaded SVG markup by removing executable tags, event handlers,
 * and dangerous URI schemes before storing in `ag-assets`.
 */
export function sanitizeSvg(svg: string): string {
  let clean = svg;

  // Remove XML processing instructions and DOCTYPE entity declarations
  clean = clean.replace(/<\?xml[\s\S]*?\?>/gi, "");
  clean = clean.replace(/<!DOCTYPE[\s\S]*?>/gi, "");
  clean = clean.replace(/<!ENTITY[\s\S]*?>/gi, "");

  // Remove dangerous elements completely (including inner content)
  const blockedTags = [
    "script",
    "foreignObject",
    "iframe",
    "object",
    "embed",
    "applet",
    "meta",
    "link",
  ];
  for (const tag of blockedTags) {
    const pairRegex = new RegExp(`<${tag}\\b[\\s\\S]*?<\\/${tag}>`, "gi");
    const selfRegex = new RegExp(`<${tag}\\b[^>]*\\/?>`, "gi");
    clean = clean.replace(pairRegex, "").replace(selfRegex, "");
  }

  // Strip inline event handlers (onClick, onload, onerror, etc.)
  clean = clean.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Neutralize javascript:, vbscript:, and data:text/html URIs in href/xlink:href/src
  clean = clean.replace(
    /\s+(href|xlink:href|src)\s*=\s*(["'])\s*(javascript:|vbscript:|data:text\/html)[\s\S]*?\2/gi,
    ""
  );

  // Neutralize expression() or javascript: inside inline style attributes
  clean = clean.replace(/expression\s*\([^)]*\)/gi, "");
  clean = clean.replace(/javascript\s*:/gi, "");

  return clean.trim();
}
