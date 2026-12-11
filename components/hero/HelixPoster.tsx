/**
 * Static poster of the hero sculpture: glass bulb, green/blue double-helix filament, vermilion base
 * ring. It paints with the HTML, stays as the fallback (no WebGL, low GPU tier, reduced motion) and
 * sits under the canvas while it fades in. Decorative.
 */

const TOP = 112;
const BOTTOM = 388;
const AMP = 46;
const TURNS = 3;

function strand(phase: number): string {
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const y = TOP + t * (BOTTOM - TOP);
        const x = 200 + AMP * Math.sin(t * TURNS * 2 * Math.PI + phase);
        pts.push(`${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
}

const RUNGS = Array.from({ length: 15 }, (_, i) => {
    const t = (i + 0.5) / 15;
    const a = t * TURNS * 2 * Math.PI;
    const y = TOP + t * (BOTTOM - TOP);
    // Rounded: Node and the browser can disagree in the last float digit, which breaks hydration.
    const r2 = (n: number) => Math.round(n * 100) / 100;
    return { y: r2(y), x1: r2(200 + AMP * Math.sin(a)), x2: r2(200 + AMP * Math.sin(a + Math.PI)), opacity: r2(0.15 + ((Math.cos(a) + 1) / 2) * 0.45) };
});

const BULB =
    "M200 50 C283 50 350 117 350 200 C350 262 314 300 288 330 C270 352 262 372 262 400 L138 400 C138 372 130 352 112 330 C86 300 50 262 50 200 C50 117 117 50 200 50 Z";

export default function HelixPoster({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 400 540" className={className} preserveAspectRatio="xMidYMid meet">
            <defs>
                <radialGradient id="hp-core" cx="50%" cy="45%" r="50%">
                    <stop offset="0%" stopColor="var(--color-syn-green)" stopOpacity="0.32" />
                    <stop offset="55%" stopColor="var(--color-syn-blue)" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="var(--color-syn-blue)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="hp-rim" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--color-cobalt)" stopOpacity="0.95" />
                    <stop offset="50%" stopColor="var(--color-ink)" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="var(--color-syn-green)" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="hp-energy" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="var(--color-syn-blue)" />
                    <stop offset="100%" stopColor="var(--color-syn-green)" />
                </linearGradient>
            </defs>

            <ellipse cx="200" cy="230" rx="190" ry="210" fill="url(#hp-core)" />
            <path d={BULB} fill="var(--color-abyss)" fillOpacity="0.35" stroke="url(#hp-rim)" strokeWidth="1.5" />
            {/* Specular streak */}
            <path d="M98 150 C108 112 140 84 176 74" fill="none" stroke="var(--color-ink)" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />

            {RUNGS.map((r) => (
                <line
                    key={r.y}
                    x1={r.x1}
                    x2={r.x2}
                    y1={r.y}
                    y2={r.y}
                    stroke="var(--color-cobalt)"
                    strokeOpacity={r.opacity}
                    strokeWidth="1.2"
                />
            ))}
            <path d={strand(0)} fill="none" stroke="url(#hp-energy)" strokeWidth="3" strokeLinecap="round" />
            <path d={strand(Math.PI)} fill="none" stroke="var(--color-syn-green)" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />

            {/* Machined base: ridged collar and cap */}
            {[408, 422, 436, 450].map((y, i) => (
                <rect key={y} x={146 + i * 2} y={y} width={108 - i * 4} height="9" rx="1" fill="var(--color-carbon)" stroke="var(--color-cobalt)" strokeOpacity="0.35" />
            ))}
            <path d="M160 462 L240 462 L226 486 L174 486 Z" fill="var(--color-chassis)" stroke="var(--color-cobalt)" strokeOpacity="0.4" />
            {/* Vermilion calibration ring: solid, never blended */}
            <ellipse cx="200" cy="404" rx="64" ry="8" fill="none" stroke="var(--color-vermilion)" strokeWidth="2.5" />
            <circle cx="200" cy="500" r="3" fill="var(--color-vermilion)" />
        </svg>
    );
}
