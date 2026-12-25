import Link from "next/link";
import FooterYear from "@/components/layout/FooterYear";
import FooterReveal from "@/components/layout/FooterReveal";
import FeedCopyButton from "@/components/layout/FeedCopyButton";
import PointerSpotlight from "@/components/v5/PointerSpotlight";
import {
    AMAZON_URL, APPLE_URL, CASTBOX_URL, INSTAGRAM_HANDLE, INSTAGRAM_URL, RSS_URL, SPOTIFY_URL,
    X_HANDLE, X_URL, YOUTUBE_CHANNEL_URL,
} from "@/lib/content/platforms";

/*
 * Act 7: the curtain footer, rendered by the root layout on every page. It is sticky to the bottom of the
 * viewport underneath the page (the wrapper in layout.tsx is opaque with a higher z-index), so the page
 * lifts away to reveal it. Bottom padding clears the fixed PlayerDeck (--deck-h). The SYNTINUUM wordmark
 * carries a pointer-tracked green/blue refraction spotlight clipped to its letters.
 */
const LISTEN = [
    { name: "Spotify", href: SPOTIFY_URL },
    { name: "Apple Podcasts", href: APPLE_URL },
    { name: "YouTube", href: YOUTUBE_CHANNEL_URL },
    { name: "Amazon Music", href: AMAZON_URL },
    { name: "Castbox", href: CASTBOX_URL },
];
const SOCIAL = [
    { name: "Instagram", handle: INSTAGRAM_HANDLE, href: INSTAGRAM_URL },
    { name: "X", handle: X_HANDLE, href: X_URL },
];
const SITE = [
    { name: "Episodes", href: "/episodes" },
    { name: "Metrics", href: "/metrics" },
    { name: "Pitch a guest", href: "/pitch" },
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";
const rowLink = `group flex items-baseline justify-between gap-4 border-b border-(--hairline) py-2 text-(--text) md:py-2.5 transition-colors hover:text-(--life) ${focusRing}`;
const heading = "telemetry mb-3 text-xs uppercase tracking-[0.18em] text-(--text-muted)";

export default function Act7Curtain() {
    const year = new Date().getFullYear();
    return (
        <footer
            id="site-footer"
            aria-label="Site footer"
            className="curtain relative z-0 bg-(--surface) text-(--text)"
            style={{ paddingBottom: "var(--deck-h, 0px)" }}
        >
            <FooterReveal />
            <noscript><style>{".curtain-mark{visibility:visible}"}</style></noscript>
            <div className="page-container px-6 pt-20 sm:px-10">
                <div className="mb-12 flex flex-col gap-4 border-b border-(--hairline) pb-6 md:flex-row md:items-end md:justify-between">
                    <p className="font-display text-display-2 uppercase text-(--text)">Join the network</p>
                    <p className="telemetry flex items-center gap-2 text-caption text-(--text-muted)">
                        <span aria-hidden className="pulse-dot size-2 rounded-full bg-(--life)" />
                        SIGNAL: <span className="text-(--life)">OPERATIONAL</span>
                    </p>
                </div>
                <div className="grid gap-7 md:grid-cols-12 md:gap-12">
                    <section aria-labelledby="footer-listen" className="md:col-span-5">
                        <h2 id="footer-listen" className={heading}>Listen</h2>
                        <ul>
                            {LISTEN.map((l) => (
                                <li key={l.name}>
                                    <a href={l.href} target="_blank" rel="noopener noreferrer" className={rowLink}>
                                        <span>{l.name}</span><span aria-hidden className="text-(--text-muted)">&#8599;</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-4 flex flex-wrap items-center">
                            <FeedCopyButton
                                url={RSS_URL}
                                className={`telemetry min-h-11 rounded-[2px] border border-(--hairline) px-3 py-2 text-xs uppercase tracking-[0.14em] text-(--text) transition-colors hover:border-(--life) hover:text-(--life) ${focusRing}`}
                            />
                        </div>
                    </section>
                    <section aria-labelledby="footer-follow" className="md:col-span-4">
                        <h2 id="footer-follow" className={heading}>Follow</h2>
                        <ul>
                            {SOCIAL.map((l) => (
                                <li key={l.name}>
                                    <a href={l.href} target="_blank" rel="noopener noreferrer" className={rowLink}>
                                        <span>{l.name}</span><span className="font-mono text-xs text-(--text-muted)">{l.handle}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                    <nav aria-label="Site" className="md:col-span-3">
                        <h2 className={heading}>The site</h2>
                        <ul>
                            {SITE.map((l) => (
                                <li key={l.name}>
                                    <Link href={l.href} className={rowLink}>
                                        <span>{l.name}</span><span aria-hidden className="text-(--text-muted)">&rarr;</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            </div>

            <PointerSpotlight className="mt-6 [container-type:inline-size] md:mt-10">
                <p
                    aria-hidden
                    className="curtain-mark select-none overflow-hidden bg-clip-text px-[1vw] pb-[0.1em] text-center font-display leading-[0.85] tracking-[-0.04em] whitespace-nowrap uppercase text-transparent [background-image:radial-gradient(28vw_circle_at_var(--mx,50%)_var(--my,40%),var(--color-signal-core),var(--color-signal)_34%,var(--color-signal-deep)_56%,transparent_76%),linear-gradient(var(--color-ink),var(--color-ink))]"
                    style={{ fontSize: "9.3cqi" }}
                >
                    Syntinuum
                </p>
            </PointerSpotlight>

            <div className="page-container px-6 sm:px-10">
                <div className="telemetry flex flex-col gap-1 border-t border-(--hairline) py-6 text-xs text-(--text-muted) sm:flex-row sm:justify-between">
                    <span>&copy; <FooterYear fallback={year} /> Syntinuum</span>
                    <span>Hosted by Haresh Murugesan</span>
                </div>
            </div>
        </footer>
    );
}
