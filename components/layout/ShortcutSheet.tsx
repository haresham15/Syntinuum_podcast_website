"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { playFoley } from "@/lib/audio/foley";

const SHORTCUTS: readonly { keys: string; action: string }[] = [
    { keys: "⌘K / CTRL+K", action: "Open quick tuner & SFX toggle" },
    { keys: "/", action: "Search episodes, guests & pages" },
    { keys: "SPACE", action: "Play / pause loaded episode" },
    { keys: "←", action: "Skip back 15 seconds" },
    { keys: "→", action: "Skip forward 30 seconds" },
    { keys: "?", action: "Toggle keyboard shortcuts" },
    { keys: "ESC", action: "Close open overlay" },
];

function isTypingTarget(el: EventTarget | null): boolean {
    if (!(el instanceof HTMLElement)) return false;
    return Boolean(
        el.isContentEditable ||
            el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'),
    );
}

export default function ShortcutSheet() {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open) {
            if (!dialog.open) dialog.showModal();
        } else if (dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "?" || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
            e.preventDefault();
            playFoley("click");
            setOpen((prev) => !prev);
        };
        const onOpen = () => {
            playFoley("click");
            setOpen(true);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("syntinuum:open-shortcuts", onOpen);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("syntinuum:open-shortcuts", onOpen);
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            onClose={() => setOpen(false)}
            onClick={(e) => {
                if (e.target === dialogRef.current) setOpen(false);
            }}
            aria-label="Keyboard shortcuts"
            className="m-auto w-[min(92vw,28rem)] overflow-visible bg-transparent p-0 backdrop:bg-(--surface)/75 backdrop:backdrop-blur-sm"
        >
            <div className="surface-chassis bg-(--surface-raised) text-(--text)">
                <div className="flex items-center justify-between gap-3 border-b border-(--hairline) px-5 py-3.5">
                    <h2 className="telemetry text-caption text-(--life)">KEYBINDINGS // REF</h2>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Close keyboard shortcuts"
                        className="grid size-9 place-items-center rounded-[2px] text-(--text-muted) transition-colors hover:text-(--text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)"
                    >
                        <X size={18} aria-hidden />
                    </button>
                </div>
                <dl className="divide-y divide-(--hairline) px-5 py-2">
                    {SHORTCUTS.map((s) => (
                        <div key={s.keys} className="flex items-center justify-between gap-4 py-3">
                            <dt className="text-sm text-(--text-muted)">{s.action}</dt>
                            <dd className="telemetry shrink-0 rounded-[2px] border border-(--hairline) bg-(--surface) px-2 py-1 text-[11px] text-(--text)">
                                {s.keys}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </dialog>
    );
}
