import type { Metadata } from "next";
import { DOMAINS } from "@/lib/content/types";
import type { Domain } from "@/lib/content/types";
import PitchForm from "@/components/pitch/PitchForm";

export const metadata: Metadata = {
    title: "Nominate an Innovator",
    description: "Know an early-stage inventor, founder or researcher building something new? Nominate them as a guest on Syntinuum: Endless Evolutions.",
    alternates: { canonical: "/pitch" },
};

export default async function PitchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const sp = await searchParams;
    const raw = Array.isArray(sp.domain) ? sp.domain[0] : sp.domain;
    const initialDomain = (DOMAINS as readonly string[]).includes(raw ?? "") ? (raw as Domain) : undefined;

    return (
        <main data-polarity="light" className="min-h-screen bg-(--surface) px-4 pb-24 pt-32 text-(--text) sm:px-8">
            <div className="mx-auto grid max-w-6xl gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
                <header className="lg:sticky lg:top-32 lg:self-start">
                    <p className="font-mono text-sm uppercase tracking-widest text-amber-ink">Syntinuum</p>
                    <h1 className="mt-3 font-display text-display-1 text-balance">Nominate an innovator</h1>
                    <p className="mt-8 max-w-md text-body-lg">
                        Syntinuum is for curious people who want to hear how new technology gets made, straight from the people making it.
                    </p>
                    <p className="mt-4 max-w-md text-body-lg text-(--text-muted)">
                        A good pitch names an early-stage invention, the founder or researcher behind it, and one clear thing that is new.
                    </p>
                </header>
                <PitchForm initialDomain={initialDomain} />
            </div>
        </main>
    );
}
