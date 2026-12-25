/**
 * Hero signal: per-frame values shared between the DOM hero and the WebGL sculpture without
 * React renders. HeroStage writes `dolly` (scroll progress through the pin, 0..1); HeroSculpture
 * writes `shockAt`, `dragYaw`, `dragPitch`, and `dragging`. HelixCanvas reads all in useFrame.
 */
export const heroSignal = {
    dolly: 0,
    shockAt: -Infinity,
    dragYaw: 0,
    dragPitch: 0,
    dragging: false,
};
