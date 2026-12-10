"use client";

import { MonitorPlay } from "lucide-react";

export const SHOW_TAB_EVENT = "episode:show-tab";

/** Switches the media tabs to Watch and scrolls them into view. */
export default function WatchButton() {
    return (
        <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent(SHOW_TAB_EVENT, { detail: "watch" }))}
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap rounded-full border border-(--hairline) px-6 py-3 font-bold text-alabaster transition-colors hover:bg-alabaster/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alabaster"
        >
            <MonitorPlay size={18} aria-hidden />
            Watch
        </button>
    );
}
