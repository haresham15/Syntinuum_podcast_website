import type { ReactNode } from "react";
import PolarityZone from "@/components/scroll/PolarityZone";

/**
 * One act of the home page story. Server component: renders
 * <section id aria-label data-act> inside a PolarityZone, which sets the scroll store's
 * activeAct while the act holds the viewport centre (the navbar reads it). v5 is dark only.
 */
export default function Act({
    id,
    label,
    className,
    children,
}: {
    /** Anchor id, e.g. "act-hero". Also the scroll store's activeAct value. */
    id: string;
    /** Accessible name of the section landmark. */
    label: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <PolarityZone polarity="dark" act={id}>
            <section id={id} aria-label={label} data-act={id} className={className}>
                {children}
            </section>
        </PolarityZone>
    );
}
