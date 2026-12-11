/*
 * Protocol copy recovered from the pre-v4 site (commit 3aab5e6) with typos fixed:
 *   eras            <- components/sections/Episodes.tsx (changelog v1.9.0 / v2.0.1 / v3.0.0)
 *   quote, story    <- components/sections/HistorySwitch.tsx
 *   host telemetry  <- components/sections/About.tsx ("> ENTITY: HOST", "LOC: OHIO_STATE_UNIV")
 *   manifesto       <- About.tsx ("milions", "puth", "continously", "meaningfull" corrected)
 * Dates and counts are never written here; components derive them from the episode data.
 */

export interface Era {
    season: 1 | 2 | 3;
    /** Changelog version as the original site printed it. */
    version: string;
    /** Era label used by the v5 era scrubber. */
    era: "ADAPT" | "ITERATION" | "SYNTINUUM";
    title: string;
    line: string;
}

export const ERAS: readonly Era[] = [
    {
        season: 1,
        version: "v1.9.0",
        era: "ADAPT",
        title: "Season 1: Retrospective Base Ground",
        line: "Analyzing the base standards established in the initial run. Lessons from the leaders in implementation.",
    },
    {
        season: 2,
        version: "v2.0.1",
        era: "ITERATION",
        title: "Season 2: The Next Iteration",
        line: "Upgrading the podcast core. New guests, higher-fidelity production and deeper analysis of product innovation in today's world.",
    },
    {
        season: 3,
        version: "v3.0.0",
        era: "SYNTINUUM",
        title: "Season 3: New Transmissions",
        line: "Initializing the next phase of Syntinuum. New guests, new innovations and new technology.",
    },
];

/** The rebrand story, in the host's words. */
export const ORIGIN_STORY: readonly string[] = [
    'We started as "Adapt: Implementing Innovations". The mission was clear, but the scope was limited.',
    "We realized that adaptation isn't just a reaction. It's a continuous synthesis of new variables, and adapting isn't the only lesson the leaders on the show had to offer.",
    "Adapting and change can't be taught like algebra. It needs to be ingested like a film or an album.",
];

export const SIGNATURE_QUOTE = "The old name was a command. The new name is a state of thinking and learning.";

/** Host dossier telemetry. EPISODES is appended by the component from the data. */
export const HOST_TELEMETRY: readonly { key: string; value: string }[] = [
    { key: "ENTITY", value: "HARESH MURUGESAN" },
    { key: "ROLE", value: "HOST" },
    { key: "LOC", value: "OHIO_STATE_UNIV" },
    { key: "STATUS", value: "OPERATIONAL" },
];

// DRAFT FOR USER APPROVAL: the original About.tsx manifesto, typos corrected, wording otherwise kept.
export const HOST_MANIFESTO: readonly string[] = [
    "The world is a rapidly compiling codebase. New frameworks for living are introduced daily. Most impact people's lives in minute ways; others are generational creations helping millions navigate the world.",
    "Syntinuum is the documentation for this new reality. We analyze innovations and inventions in their earliest form, while they are still being put through countless unit tests and their creators are continuously checking how they will change the world.",
    "Our goal is to document the progress of these creations and motivate the next generation to continue the creative, breakthrough process for meaningful change.",
];

export const HOST_PILLARS: readonly { code: string; title: string; line: string }[] = [
    { code: "MOD_01", title: "Tech Implementations", line: "Analysis of emerging tech stacks in material reality." },
    { code: "MOD_02", title: "System Updates", line: "Tracking the evolution of global adaptation strategies." },
];
