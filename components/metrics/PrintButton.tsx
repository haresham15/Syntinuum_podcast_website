"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
    return (
        <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-[2px] bg-(--text) px-6 py-3 font-mono text-sm text-(--surface) outline-none transition-opacity hover:opacity-85 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vermilion"
        >
            <Printer size={16} aria-hidden />
            Print / Save as PDF
        </button>
    );
}
