/**
 * Hero signal: per-frame values shared between the DOM hero and the WebGL sculpture without
 * React renders. HeroStage writes `dolly` (scroll progress through the pin, 0..1); the sculpture
 * button writes `shockAt` (performance.now() of the last click). HelixCanvas reads both in useFrame.
 */
export const heroSignal = {
    dolly: 0,
    shockAt: -Infinity,
};
