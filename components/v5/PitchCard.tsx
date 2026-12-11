import Link from "next/link";

/** Trailing deck card: no claim about the next episode, only an invitation to nominate a guest. */
export default function PitchCard({ next }: { next: string }) {
    return (
        <article aria-labelledby="pitch-card-title" className="surface-chassis flex aspect-[4/5] w-full flex-col justify-between p-6 sm:p-8">
            <p className="telemetry text-caption text-(--text-muted)">
                NEXT_TRANSMISSION <span className="text-(--structure)">{"//"}</span> {next}
            </p>
            <div>
                <h3 id="pitch-card-title" className="font-display text-display-2 uppercase text-(--text)">
                    Nominate an innovator
                </h3>
                <p className="mt-4 max-w-[30ch] text-body text-(--text-muted)">
                    Know a founder or researcher building something new? Pitch them for a future episode.
                </p>
                <Link
                    href="/pitch"
                    className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-[2px] bg-(--cta-bg) px-6 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                >
                    PITCH A GUEST <span aria-hidden>→</span>
                </Link>
            </div>
        </article>
    );
}
