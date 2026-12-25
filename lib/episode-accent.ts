/**
 * Validates an episode's cover-derived accentHex against Syntinuum's v5.6
 * banned-hue band (indigo/violet/purple/magenta: 225–345 deg).
 * Returns null when missing, malformed, or banned so callers fall back to `var(--structure)`.
 */
const HEX_6_RE = /^#[0-9a-f]{6}$/i;

export function safeEpisodeAccent(hex?: string): string | null {
    if (!hex || !HEX_6_RE.test(hex)) return null;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    if (d === 0) return hex;
    let h = 0;
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    const hue = (h + 360) % 360;
    if (hue >= 225 && hue <= 345) return null;
    return hex;
}
