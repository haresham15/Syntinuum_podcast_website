import { Suspense } from "react";
import Act from "./Act";
import DiscographyIndex from "./DiscographyIndex";
import DiscographyList from "./DiscographyList";
import { getAllEpisodes } from "@/lib/episodes";
import { catalogDomains } from "@/lib/metrics";

/*
 * Act 5: the full discography as a thin editorial index, newest first, grouped by season. The whole
 * list is server markup (every row visible with no JS); DiscographyIndex only adds the domain chips,
 * the URL state, the FLIP filtering and the cursor cover preview on top of it.
 */

export default async function Act5Discography() {
    const episodes = [...(await getAllEpisodes())].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    if (!episodes.length) return null;
    const seasons = [...new Set(episodes.map((e) => e.season))].sort((a, b) => b - a);
    const domains = catalogDomains(episodes);
    const items = episodes.map((e) => ({ slug: e.slug, domains: e.domains as string[] }));

    // Reserved height for the chips + count row (filled client-side), so hydration doesn't shift the list.
    // Only when scripting is on: without JS the row never fills, so it must not leave a blank band.
    const slotClass = "[@media(scripting:enabled)]:min-h-[220px] max-[389px]:[@media(scripting:enabled)]:min-h-[248px] max-[339px]:[@media(scripting:enabled)]:min-h-[300px] sm:[@media(scripting:enabled)]:min-h-[168px] lg:[@media(scripting:enabled)]:min-h-[116px]";
    const list = <DiscographyList episodes={episodes} />;

    return (
        <Act id="act-discography" polarity="light" label="Discography" className="scroll-mt-20 py-24 md:py-32">
            <div className="page-container px-6 sm:px-10">
                <h2 className="font-display text-display-1 text-(--text)">Every episode</h2>
                {/* DRAFT FOR USER REVIEW */}
                <p className="mt-4 max-w-[48ch] text-body-lg text-(--text-muted)">
                    {episodes.length} conversations across {seasons.length} seasons, newest first.
                </p>
                <div className="mt-12">
                    <Suspense
                        fallback={
                            <>
                                <div className={slotClass} />
                                {list}
                            </>
                        }
                    >
                        <DiscographyIndex domains={domains} items={items} total={episodes.length} slotClass={slotClass}>
                            {list}
                        </DiscographyIndex>
                    </Suspense>
                </div>
            </div>
        </Act>
    );
}
