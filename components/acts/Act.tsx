import type { ReactNode } from "react";
import PolarityZone from "@/components/scroll/PolarityZone";
import type { Polarity } from "@/lib/scroll/store";

/**
 * One act of the home page story. Server component: renders
 * <section id aria-label data-act> inside a PolarityZone, which flips the page polarity
 * and sets the scroll store's activeAct while the act holds the viewport centre.
 */
export default function Act({
    id,
    polarity,
    label,
    className,
    children,
}: {
    /** Anchor id, e.g. "act-hero". Also the scroll store's activeAct value. */
    id: string;
    polarity: Polarity;
    /** Accessible name of the section landmark. */
    label: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <PolarityZone polarity={polarity} act={id}>
            <section id={id} aria-label={label} data-act={id} className={className}>
                {children}
            </section>
        </PolarityZone>
    );
}
