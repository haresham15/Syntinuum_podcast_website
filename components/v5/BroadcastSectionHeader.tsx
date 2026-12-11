import type { ReactNode } from "react";
import { clsx } from "clsx";

/**
 * Section header for every v5 act: the Syne title aligns hard left over a ghosted index numeral,
 * telemetry aligns right, and a 1px hairline closes the strip. Never centered (see /CLAUDE.md).
 */
export default function BroadcastSectionHeader({
    index,
    title,
    accent,
    telemetry,
    actions,
    as: Heading = "h2",
    id,
    className,
}: {
    /** Ghost numeral behind the title, e.g. "03". Decorative. */
    index?: string;
    title: string;
    /** One word set in Instrument Serif italic after the title. */
    accent?: string;
    /** Right-aligned mono line(s). */
    telemetry?: ReactNode;
    /** Extra controls under the telemetry (view switchers and the like). */
    actions?: ReactNode;
    as?: "h1" | "h2" | "h3";
    id?: string;
    className?: string;
}) {
    return (
        <header
            className={clsx(
                "relative isolate flex flex-col gap-6 border-b border-(--hairline) pb-6 md:flex-row md:items-end md:justify-between md:gap-10",
                className,
            )}
        >
            <div className="relative min-w-0 flex-1 [container-type:inline-size]">
                {index && (
                    <span
                        aria-hidden
                        className="pointer-events-none absolute -top-[0.42em] -left-[0.04em] -z-10 select-none font-display text-[clamp(6rem,3.5rem+11vw,15rem)] leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_color-mix(in_oklch,var(--structure)_35%,transparent)]"
                    >
                        {index}
                    </span>
                )}
                <Heading id={id} className="display-fit font-display text-display-1 uppercase text-(--text)">
                    {title}
                    {accent && (
                        <>
                            {" "}
                            <span className="font-serif-accent font-normal normal-case tracking-normal text-(--life) italic">
                                {accent}
                            </span>
                        </>
                    )}
                </Heading>
            </div>
            {(telemetry || actions) && (
                <div className="flex shrink-0 flex-col gap-4 md:items-end md:text-right">
                    {telemetry && <div className="telemetry text-caption text-(--text-muted)">{telemetry}</div>}
                    {actions}
                </div>
            )}
        </header>
    );
}
