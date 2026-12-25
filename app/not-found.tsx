import Link from "next/link";
import { getLatestEpisode } from "@/lib/episodes";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

export default function NotFound() {
    const latest = getLatestEpisode();
    return (
        <main className="flex min-h-[82svh] items-center bg-(--surface) px-6 pt-28 pb-20 text-(--text) sm:px-10">
            <div className="page-container">
                <section aria-labelledby="not-found-title" className="surface-chassis max-w-3xl p-8 sm:p-12">
                    <p className="telemetry text-caption text-(--text-muted)">
                        ERR_404 <span className="text-(--structure)">{"//"}</span>{" "}
                        <span className="text-(--catalyst)">SIGNAL_LOST</span>
                    </p>
                    <h1 id="not-found-title" className="mt-4 font-display text-[clamp(1.65rem,4.2vw,3rem)] leading-[1.02] font-extrabold uppercase tracking-[-0.02em] text-(--text)">
                        Signal lost
                    </h1>
                    <p className="mt-4 max-w-[46ch] text-body-lg text-(--text-muted)">
                        The frequency you tuned to does not match any episode or dossier in the archive.
                    </p>
                    <div aria-hidden className="ticks mt-8 w-full" />
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <Link
                            href={`/episodes/${latest.slug}`}
                            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[2px] bg-(--cta-bg) px-6 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 ${focusRing}`}
                        >
                            LATEST EPISODE <span aria-hidden>→</span>
                        </Link>
                        <Link
                            href="/episodes"
                            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[2px] border border-(--structure) px-6 font-semibold tracking-wide text-(--text) transition-colors hover:bg-(--structure-fill)/15 ${focusRing}`}
                        >
                            ALL EPISODES
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
