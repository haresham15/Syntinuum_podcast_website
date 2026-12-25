"use client";

import Link from "next/link";
import { useEffect } from "react";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)";

export default function RouteError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("[app-error]", error.digest ?? error.message);
    }, [error]);

    return (
        <main className="flex min-h-[82svh] items-center bg-(--surface) px-6 pt-28 pb-20 text-(--text) sm:px-10">
            <div className="page-container">
                <section aria-labelledby="error-title" className="surface-chassis max-w-3xl p-8 sm:p-12">
                    <p className="telemetry text-caption text-(--text-muted)">
                        ERR_500 <span className="text-(--structure)">{"//"}</span>{" "}
                        <span className="text-(--catalyst)">CIRCUIT_FAULT</span>
                    </p>
                    <h1 id="error-title" className="mt-4 font-display text-[clamp(1.65rem,4.2vw,3rem)] leading-[1.02] font-extrabold uppercase tracking-[-0.02em] text-(--text)">
                        Signal interrupted
                    </h1>
                    <p className="mt-4 max-w-[46ch] text-body-lg text-(--text-muted)">
                        Something broke while rendering this page. Retry the transmission or return to the archive.
                    </p>
                    {error.digest && (
                        <p className="telemetry mt-4 text-xs text-(--text-muted)">REF // {error.digest}</p>
                    )}
                    <div aria-hidden className="ticks mt-8 w-full" />
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <button
                            type="button"
                            onClick={reset}
                            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[2px] bg-(--cta-bg) px-6 font-semibold tracking-wide text-(--cta-ink) transition-[filter] hover:brightness-110 ${focusRing}`}
                        >
                            RETRY SIGNAL
                        </button>
                        <Link
                            href="/"
                            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[2px] border border-(--structure) px-6 font-semibold tracking-wide text-(--text) transition-colors hover:bg-(--structure-fill)/15 ${focusRing}`}
                        >
                            RETURN HOME
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
