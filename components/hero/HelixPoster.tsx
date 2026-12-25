/**
 * Static poster of the v5.5 broadcast valve sculpture: borosilicate glass bulb with exhaust seal
 * tip, green/blue double-helix filament with cathode stem and base-pair nodes, multi-stage machined
 * forged-carbon base with heatsink fins, telemetry LED ring and sharp solid vermilion calibration
 * ring. Paints immediately with SSR HTML, serves reduced-motion and low-GPU fallback, and crossfades
 * cleanly beneath the WebGL canvas once ready.
 */

const TOP = 114;
const BOTTOM = 354;
const AMP = 42;
const TURNS = 3.2;

const r2 = (n: number) => Math.round(n * 100) / 100;

function strand(phase: number): string {
    const pts: string[] = [];
    for (let i = 0; i <= 140; i++) {
        const t = i / 140;
        const y = TOP + t * (BOTTOM - TOP);
        const pinch = t < 0.08 ? 0.65 + (t / 0.08) * 0.35 : t > 0.94 ? 1 - ((t - 0.94) / 0.06) * 0.22 : 1;
        const x = 200 + AMP * pinch * Math.sin(t * TURNS * 2 * Math.PI + phase);
        pts.push(`${i ? "L" : "M"}${r2(x)} ${r2(y)}`);
    }
    return pts.join(" ");
}

const RUNGS = Array.from({ length: 18 }, (_, i) => {
    const t = (i + 0.5) / 18;
    const a = t * TURNS * 2 * Math.PI;
    const y = r2(TOP + t * (BOTTOM - TOP));
    const x1 = r2(200 + AMP * Math.sin(a));
    const x2 = r2(200 + AMP * Math.sin(a + Math.PI));
    const opacity = r2(0.2 + ((Math.cos(a) + 1) / 2) * 0.52);
    return { y, x1, x2, opacity };
});

// Smooth borosilicate globe with subtle vacuum-tube exhaust seal pip at the crown.
const BULB =
    "M200 32 C206 32 210 38 214 48 C292 56 346 122 346 200 C346 264 310 302 286 332 C270 352 264 370 264 396 L136 396 C136 370 130 352 114 332 C90 302 54 264 54 200 C54 122 108 56 186 48 C190 38 194 32 200 32 Z";

const FINS = Array.from({ length: 9 }, (_, i) => 144 + i * 14);

export default function HelixPoster({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 400 540" className={className} preserveAspectRatio="xMidYMid meet">
            <defs>
                <radialGradient id="hp-core" cx="50%" cy="44%" r="50%">
                    <stop offset="0%" stopColor="var(--color-signal-bright)" stopOpacity="0.22" />
                    <stop offset="52%" stopColor="var(--color-signal-deep)" stopOpacity="0.10" />
                    <stop offset="100%" stopColor="var(--color-signal-deep)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="hp-rim" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--color-signal)" stopOpacity="0.95" />
                    <stop offset="48%" stopColor="var(--color-ink)" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="var(--color-signal-bright)" stopOpacity="0.88" />
                </linearGradient>
                <linearGradient id="hp-energy" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="var(--color-signal-deep)" />
                    <stop offset="55%" stopColor="var(--color-signal-bright)" />
                    <stop offset="100%" stopColor="var(--color-signal-core)" />
                </linearGradient>
                <linearGradient id="hp-metal" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--color-signal)" stopOpacity="0.26" />
                    <stop offset="30%" stopColor="var(--color-carbon)" />
                    <stop offset="70%" stopColor="var(--color-chassis)" />
                    <stop offset="100%" stopColor="var(--color-signal-bright)" stopOpacity="0.22" />
                </linearGradient>
            </defs>

            {/* Ambient chamber glow */}
            <ellipse cx="200" cy="222" rx="185" ry="200" fill="url(#hp-core)" />

            {/* Borosilicate glass envelope */}
            <path d={BULB} fill="var(--color-abyss)" fillOpacity="0.28" stroke="url(#hp-rim)" strokeWidth="1.6" />
            {/* Studio softbox streaks */}
            <path d="M96 154 C106 112 138 82 174 72" fill="none" stroke="var(--color-ink)" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M312 168 C306 130 286 98 260 80" fill="none" stroke="var(--color-signal-bright)" strokeOpacity="0.42" strokeWidth="1.5" strokeLinecap="round" />
            {/* Thick neck seal lip */}
            <ellipse cx="200" cy="396" rx="64" ry="7" fill="none" stroke="var(--color-ink)" strokeOpacity="0.26" strokeWidth="2" />

            {/* Axial plasma spine */}
            <line x1="200" y1={TOP} x2="200" y2={BOTTOM} stroke="url(#hp-energy)" strokeOpacity="0.22" strokeWidth="14" strokeLinecap="round" />

            {/* Internal cathode insulator core and lead rods */}
            <rect x="170" y="366" width="60" height="30" rx="2" fill="var(--color-carbon)" stroke="var(--color-signal)" strokeOpacity="0.45" />
            <line x1="184" y1="354" x2="184" y2="372" stroke="var(--color-steel)" strokeWidth="2.4" />
            <line x1="216" y1="354" x2="216" y2="372" stroke="var(--color-steel)" strokeWidth="2.4" />
            {/* Crown tie ring */}
            <ellipse cx="200" cy={TOP} rx="32" ry="4.5" fill="none" stroke="var(--color-signal)" strokeOpacity="0.7" strokeWidth="1.4" />

            {/* Base-pair rungs and socket nodes */}
            {RUNGS.map((r) => (
                <g key={r.y}>
                    <line
                        x1={r.x1}
                        x2={r.x2}
                        y1={r.y}
                        y2={r.y}
                        stroke="var(--color-signal)"
                        strokeOpacity={r.opacity}
                        strokeWidth="1.2"
                    />
                    <circle cx={r.x1} cy={r.y} r="2.2" fill="var(--color-signal-bright)" fillOpacity={r2(Math.min(1, r.opacity + 0.35))} />
                    <circle cx={r.x2} cy={r.y} r="2.2" fill="var(--color-signal-bright)" fillOpacity={r2(Math.min(1, r.opacity + 0.35))} />
                </g>
            ))}

            {/* Double-helix bio-teal filaments */}
            <path d={strand(0)} fill="none" stroke="url(#hp-energy)" strokeWidth="3.2" strokeLinecap="round" />
            <path d={strand(Math.PI)} fill="none" stroke="var(--color-signal-bright)" strokeOpacity="0.82" strokeWidth="2.4" strokeLinecap="round" />

            {/* Multi-stage machined forged-carbon base */}
            {/* Upper bayonet flange */}
            <path d="M132 396 L268 396 L272 414 L128 414 Z" fill="url(#hp-metal)" stroke="var(--color-signal)" strokeOpacity="0.45" />
            {/* Micro-index dial ticks */}
            {Array.from({ length: 13 }, (_, i) => {
                const x = 138 + i * 10.3;
                const h = i % 3 === 0 ? 7 : 4;
                return <line key={i} x1={x} y1={409 - h} x2={x} y2="409" stroke="var(--color-ink)" strokeOpacity="0.45" strokeWidth="1" />;
            })}

            {/* Sharp solid vermilion calibration ring (unblended, never blurred) */}
            <rect x="131" y="416" width="138" height="7" rx="1" fill="var(--color-vermilion)" />

            {/* Cooling barrel + radial heatsink fins */}
            <rect x="138" y="426" width="124" height="44" rx="2" fill="url(#hp-metal)" stroke="var(--color-signal)" strokeOpacity="0.35" />
            {FINS.map((x) => (
                <rect key={x} x={x} y="430" width="4" height="36" rx="0.5" fill="var(--color-carbon)" stroke="var(--color-signal)" strokeOpacity="0.3" />
            ))}

            {/* Telemetry LED micro-ring + chamfered foot cap */}
            <path d="M142 472 L258 472 L248 492 L152 492 Z" fill="var(--color-chassis)" stroke="var(--color-signal)" strokeOpacity="0.4" />
            <line x1="150" y1="477" x2="250" y2="477" stroke="var(--color-signal-bright)" strokeOpacity="0.6" strokeWidth="1.6" />
        </svg>
    );
}
