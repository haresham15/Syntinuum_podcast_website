import { Suspense } from "react";
import Act from "./Act";
import DiscographyIndex from "./DiscographyIndex";
import DiscographyList from "./DiscographyList";
import BroadcastSectionHeader from "@/components/v5/BroadcastSectionHeader";
import ArchiveViews, { type ArchiveItem } from "@/components/v5/ArchiveViews";
import EpisodeCard from "@/components/v5/EpisodeCard";
import KineticCarousel from "@/components/v5/KineticCarousel";
import { getAllEpisodes } from "@/lib/episodes";
import { catalogDomains } from "@/lib/metrics";

const SEASON_LABELS: Record<number, string> = {
    3: "Season 03 // Growing & learning",
    2: "Season 02 // The next iteration",
    1: "Season 01 // Base ground",
};

const DECK_SIZES = "(min-width: 1024px) 340px, (min-width: 640px) 300px, 64vw";

/*
 * Act 4: the archive (Seasons 02 and 01). Cards and the index list are server markup; ArchiveViews
 * switches between the deck carousels (default, and the no-JS view), the 3D coverflow and the index,
 * with shared ?domain= filters. `seasons` lists which seasons the archive holds; /episodes passes all.
 */
export default async function Act5Discography({
    seasons = [2, 1],
    id = "act-archive",
    headingLevel = "h2",
    title = "Archive",
    index: indexNumeral = "04",
}: {
    seasons?: number[];
    id?: string;
    headingLevel?: "h1" | "h2";
    title?: string;
    /** Ghost numeral behind the header; null for none. */
    index?: string | null;
}) {
    const all = [...(await getAllEpisodes())].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    const episodes = all.filter((e) => seasons.includes(e.season));
    if (!episodes.length) return null;
    const domains = catalogDomains(episodes);
    const items: ArchiveItem[] = episodes.map((e) => ({
        slug: e.slug,
        season: e.season,
        domains: e.domains as string[],
        text: [e.title, e.product, ...e.guests.flatMap((g) => [g.name, g.organization ?? ""]), ...e.domains].join(" ").toLowerCase(),
    }));
    const cards = Object.fromEntries(episodes.map((e) => [e.slug, <EpisodeCard key={e.slug} episode={e} sizes={DECK_SIZES} />]));
    const seasonList = [...seasons].sort((a, b) => b - a).map((s) => ({ season: s, label: SEASON_LABELS[s] ?? `Season ${String(s).padStart(2, "0")}` }));

    // Reserved height for the index chips + count row (filled client-side), so hydration doesn't shift the list.
    const slotClass = "[@media(scripting:enabled)]:min-h-[220px] max-[389px]:[@media(scripting:enabled)]:min-h-[248px] max-[339px]:[@media(scripting:enabled)]:min-h-[300px] sm:[@media(scripting:enabled)]:min-h-[168px] lg:[@media(scripting:enabled)]:min-h-[116px]";
    const list = <DiscographyList episodes={episodes} headingLevel={headingLevel === "h1" ? 2 : 3} />;
    const index = (
        <Suspense fallback={list}>
            <DiscographyIndex domains={domains} items={items.map(({ slug, domains }) => ({ slug, domains }))} total={episodes.length} slotClass={slotClass}>
                {list}
            </DiscographyIndex>
        </Suspense>
    );
    const span = seasons.length > 1 ? `S${String(Math.max(...seasons)).padStart(2, "0")}–S${String(Math.min(...seasons)).padStart(2, "0")}` : `S${String(seasons[0]).padStart(2, "0")}`;

    return (
        <Act id={id} label={title} className="relative isolate scroll-mt-20 py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <BroadcastSectionHeader
                    as={headingLevel}
                    index={indexNumeral ?? undefined}
                    title={title}
                    telemetry={
                        <>
                            {span} <span className="text-(--structure)">{"//"}</span> {String(episodes.length).padStart(2, "0")} TRANSMISSIONS
                        </>
                    }
                />
            </div>
            <div className="mt-10">
                {/* ArchiveViews reads the URL, so the server HTML (and the no-JS page) is this deck view. */}
                <Suspense
                    fallback={
                        <div className="space-y-20 pt-[7.5rem] [@media(scripting:none)]:pt-0">
                            {seasonList.map((s) => (
                                <KineticCarousel key={s.season} label={`${s.label} episodes`} heading={<h3 className="font-display text-display-2 uppercase text-(--text)">{s.label}</h3>}>
                                    {episodes.filter((e) => e.season === s.season).map((e) => (
                                        <div key={e.slug}>{cards[e.slug]}</div>
                                    ))}
                                </KineticCarousel>
                            ))}
                        </div>
                    }
                >
                    <ArchiveViews items={items} seasons={seasonList} cards={cards} domains={domains} index={index} />
                </Suspense>
            </div>
        </Act>
    );
}
