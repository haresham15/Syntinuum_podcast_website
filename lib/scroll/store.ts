/**
 * Scroll store. SmoothScroll (components/scroll/SmoothScroll.tsx) writes it on every
 * scroll frame; acts and, later, WebGL frame loops read it with `scrollStore.getState()`
 * so per-frame values never cause a React render. No DOM access in this file.
 */
import { createStore } from "zustand/vanilla";
import { useStore } from "zustand";

export type ScrollDirection = 1 | -1 | 0;
export type Polarity = "dark" | "light";
export const DEFAULT_POLARITY: Polarity = "dark";

/** The part of a Lenis instance the app uses. Structural, so tests can pass a fake. */
export interface ScrollEngine {
    stop(): void;
    start(): void;
    /** Re-measure the page (after a route change replaced its content). */
    resize(): void;
    scrollTo(
        target: number | string | HTMLElement,
        options?: { offset?: number; immediate?: boolean; force?: boolean; lock?: boolean; onComplete?: () => void },
    ): void;
}

/** One scroll reading. Omitted or non-finite fields are left unchanged. */
export interface ScrollSample {
    progress?: number;
    velocity?: number;
    direction?: number;
}

export interface ScrollState {
    /** Page scroll progress, 0 at the top and 1 at the bottom. */
    progress: number;
    /** Signed px per frame at 60 fps (Lenis velocity; ScrollTrigger px/s ÷ 60 under reduced motion). */
    velocity: number;
    direction: ScrollDirection;
    /** prefers-reduced-motion: reduce. No Lenis, no pins, no scrubs. */
    reduced: boolean;
    /** id of the <Act> whose zone holds the viewport centre. */
    activeAct: string | null;
    /** Polarity currently set on <html data-polarity>. */
    polarity: Polarity;
    /** The live Lenis instance, or null (reduced motion, server, before mount). */
    lenis: ScrollEngine | null;
    /** Number of open scroll locks (modal sheets). */
    locks: number;

    setScroll(sample: ScrollSample): void;
    setReduced(reduced: boolean): void;
    setActiveAct(id: string | null): void;
    setPolarity(polarity: Polarity): void;
    setLenis(lenis: ScrollEngine | null): void;
    /** Stops smooth scroll until every lock is released. Returns an idempotent release. */
    lockScroll(): () => void;
}

export type ScrollStore = ReturnType<typeof createScrollStore>;

const sign = (n: number): ScrollDirection => (n > 0 ? 1 : n < 0 ? -1 : 0);

/** Factory so tests get a fresh store; the app uses the `scrollStore` singleton. */
export function createScrollStore() {
    return createStore<ScrollState>()((set, get) => ({
        progress: 0,
        velocity: 0,
        direction: 0,
        reduced: false,
        activeAct: null,
        polarity: DEFAULT_POLARITY,
        lenis: null,
        locks: 0,

        setScroll({ progress, velocity, direction }) {
            const s = get();
            const next: Partial<ScrollState> = {};
            if (progress !== undefined && Number.isFinite(progress)) {
                const p = Math.min(1, Math.max(0, progress));
                if (p !== s.progress) next.progress = p;
            }
            if (velocity !== undefined && Number.isFinite(velocity) && velocity !== s.velocity) next.velocity = velocity;
            if (direction !== undefined && Number.isFinite(direction)) {
                const d = sign(direction);
                if (d !== s.direction) next.direction = d;
            }
            if (Object.keys(next).length > 0) set(next);
        },

        setReduced(reduced) {
            set({ reduced });
        },

        setActiveAct(activeAct) {
            set({ activeAct });
        },

        setPolarity(polarity) {
            if (polarity !== "dark" && polarity !== "light") return;
            set({ polarity });
        },

        setLenis(lenis) {
            if (lenis && get().locks > 0) lenis.stop();
            set({ lenis });
        },

        lockScroll() {
            const locks = get().locks + 1;
            set({ locks });
            if (locks === 1) get().lenis?.stop();
            let released = false;
            return () => {
                if (released) return;
                released = true;
                const left = Math.max(0, get().locks - 1);
                set({ locks: left });
                if (left === 0) get().lenis?.start();
            };
        },
    }));
}

export const scrollStore = createScrollStore();

/** React hook: subscribe to a slice of the scroll store. Avoid per-frame fields in React trees. */
export function useScroll<T>(selector: (state: ScrollState) => T): T {
    return useStore(scrollStore, selector);
}
