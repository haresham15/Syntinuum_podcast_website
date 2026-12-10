import Image from "next/image";
import Link from "next/link";
import type { EpisodeCard } from "@/lib/content/types";

export type RelatedCard = EpisodeCard & { index: string };

export default function RelatedTransmissions({ items }: { items: RelatedCard[] }) {
    if (!items.length) return null;
    return (
        <section data-polarity="dark" className="bg-(--surface) px-4 py-20 text-(--text) sm:px-8">
            <div className="mx-auto max-w-6xl">
                <h2 className="mb-10 font-display text-display-2">Related transmissions</h2>
                <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((ep) => (
                        <li key={ep.slug}>
                            <Link href={`/episodes/${ep.slug}`} className="group block outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber">
                                <div className="relative aspect-video overflow-hidden rounded-lg bg-obsidian-2">
                                    <Image src={ep.coverImage} alt={`Cover art for ${ep.title}`} fill sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw" className="object-cover opacity-90 transition-opacity group-hover:opacity-100" />
                                </div>
                                <p className="mt-4 font-mono text-xs uppercase tracking-widest text-(--text-muted)">{ep.index}</p>
                                <h3 className="mt-1 font-display text-3xl leading-tight group-hover:underline group-hover:decoration-amber group-hover:underline-offset-4">{ep.title}</h3>
                                <p className="mt-1 text-sm text-(--text-muted)">{ep.guestNames}</p>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
