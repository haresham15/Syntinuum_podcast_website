import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { heroSignal } from "@/lib/hero/signal";
import { audioStore } from "@/lib/audio/store";
import { getEnvelope } from "@/lib/audio/envelope";
import { hashString, seededRandom } from "@/lib/audio/hash";

/*
 * Client-only: loaded by HeroSculpture through next/dynamic (ssr: false).
 *
 * Syntinuum v5.5 Broadcast Valve:
 *  - Smooth borosilicate glass envelope (outer specular clearcoat + custom Fresnel/chromatic rim shell
 *    + thick neck lip; front-side only so alpha transparency stays crystal-clear over abyss canvas)
 *  - Double-helix bio-teal filament core (dual-frequency simplex flow shader, 22 base-pair rungs,
 *    44 exact-seated socket nodes, central plasma spine, alpha-safe volumetric core halo)
 *  - 140 deterministic ionized vacuum motes orbiting inside the bulb chamber
 *  - Internal cathode stem & ceramic insulator so both strands mount physically into the base
 *  - Multi-stage machined forged-carbon base with chamfered bayonet flange, recessed calibration groove,
 *    solid vermilion calibration ring (#FF3B1D, unblended), 36 micro-index ticks, 16 radial heatsink
 *    fins, procedural 256x256 twill PBR maps, and audio-reactive bottom telemetry ring.
 *
 * One WebGL context per page. Frame loop pauses off-screen / hidden tab. Full disposal on unmount.
 */

const SIGNAL_DEEP = new THREE.Color("#058490");
const SIGNAL_MID = new THREE.Color("#04b2bc");
const SIGNAL = new THREE.Color("#02cac8");
const SIGNAL_BRIGHT = new THREE.Color("#17e8d9");
const SIGNAL_CORE = new THREE.Color("#80f6e6");
const VERMILION = "#ff3b1d";

// Shared dimensional datums (1 unit = 1 sculpture meter)
const NECK_DATUM_Y = -0.82;
const HELIX_BOTTOM = -0.58;
const HELIX_TOP = 1.06;
const HELIX_R = 0.255;
const TURNS = 3.2;
const RUNG_COUNT = 22;
const FIN_COUNT = 16;
const TICK_COUNT = 36;
const MOTE_COUNT = 140;
const SHOCK_MS = 950;

// Ashima 3D simplex noise (MIT), used for curl-like energy advection along the filament.
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const FILAMENT_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
void main(){
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  vPos = position;
  gl_Position = projectionMatrix * mv;
}`;

const FILAMENT_FRAG = /* glsl */ `
uniform float uTime;
uniform float uShock;
uniform float uEnergy;
uniform vec3 uSignalBright;
uniform vec3 uSignalDeep;
uniform vec3 uSignalCore;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
${NOISE}
void main(){
  float flow = snoise(vec3(vUv.x * 5.2 - uTime * (0.65 + uEnergy * 0.65), vPos.y * 2.1, uTime * 0.16));
  flow += 0.55 * snoise(vec3(vUv.x * 13.0 - uTime * (1.15 + uEnergy * 0.9), vPos.x * 3.4, uTime * 0.28));
  float k = smoothstep(-0.55, 0.78, flow);
  vec3 col = mix(uSignalDeep, uSignalBright, k);

  // Bright axial core (faces camera) + electric rim glow (grazing angle)
  float ndv = clamp(dot(vNormal, vView), 0.0, 1.0);
  float core = pow(max(ndv, 1e-4), 2.2);
  float fres = pow(max(1.0 - ndv, 1e-4), 2.4);

  // Travelling click shockwave band up the helix
  float shockDelta = (vUv.x - uShock) * 10.0;
  float wakeDelta = (vUv.x - (uShock - 0.11)) * 5.5;
  float band = uShock < 0.0 ? 0.0 : exp(-(shockDelta * shockDelta));
  float wake = uShock < 0.0 ? 0.0 : exp(-(wakeDelta * wakeDelta)) * 0.45;

  // Standing micro-pulse harmonic along strand
  float pulse = 0.5 + 0.5 * sin(vUv.x * 24.0 - uTime * (2.6 + uEnergy * 3.0));
  float endFade = smoothstep(0.0, 0.05, vUv.x) * (1.0 - 0.25 * smoothstep(0.92, 1.0, vUv.x));

  float gain = 0.85 + 0.55 * uEnergy + 0.2 * pulse;
  vec3 emission = col * (0.65 + 0.95 * k) * gain;
  emission += mix(uSignalCore, uSignalBright, k) * core * (0.55 + 0.35 * uEnergy);
  emission += mix(uSignalDeep, uSignalBright, 0.55) * fres * 0.85;
  emission += mix(uSignalBright, vec3(0.95, 1.0, 0.98), 0.55) * (band * 2.4 + wake * 0.8);
  emission *= (0.5 + 0.5 * endFade);
  gl_FragColor = vec4(emission, 1.0);
}`;

// Optical borosilicate shell: Fresnel rim, bio-teal tonal edge split, sleek studio softbox streaks.
const GLASS_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorldPos;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const GLASS_FRAG = /* glsl */ `
uniform float uEnergy;
uniform float uShock;
uniform vec3 uSignalBright;
uniform vec3 uSignalDeep;
uniform vec3 uSignal;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorldPos;
varying vec2 vUv;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);

  // Schlick Fresnel tuned for dark borosilicate glass over abyss canvas
  float fres = pow(max(1.0 - ndv, 1e-4), 2.8);
  float rimSharp = pow(max(1.0 - ndv, 1e-4), 5.2);

  // Tonal directional edge split (mid-teal key left, bright seafoam rim right)
  float sideSplit = smoothstep(-0.65, 0.65, N.x);
  vec3 rimCol = mix(uSignal, uSignalBright, sideSplit);

  // Two sleek curved studio softbox strip reflections (vertical lens-like streaks, not round blobs)
  vec3 R = reflect(-V, N);
  vec3 Rn = normalize(vec3(R.x * 1.15, R.y * 0.16, R.z));
  float keyStrip = smoothstep(0.84, 0.992, dot(Rn, normalize(vec3(-0.76, 0.08, 0.64)))) * smoothstep(-0.35, 0.2, N.y) * smoothstep(0.95, 0.35, N.y);
  float fillStrip = smoothstep(0.88, 0.994, dot(Rn, normalize(vec3(0.82, 0.06, 0.56)))) * smoothstep(-0.25, 0.2, N.y);
  float topArc = smoothstep(0.88, 0.995, dot(R, normalize(vec3(-0.18, 0.95, 0.26))));

  // Faint travelling reflection glint when the helix shockwave fires
  float glassShockDelta = (vWorldPos.y - mix(-0.7, 1.15, uShock)) * 5.2;
  float shockRing = uShock < 0.0 ? 0.0 : exp(-(glassShockDelta * glassShockDelta));

  // Keep interior crystal-clear so the double helix burns fiercely through obsidian glass
  vec3 color = rimCol * fres * (0.76 + 0.22 * uEnergy);
  color += vec3(0.88, 0.94, 1.0) * rimSharp * 0.62;
  color += mix(vec3(0.84, 0.96, 0.98), uSignal, 0.4) * keyStrip * 0.78;
  color += mix(vec3(0.82, 1.0, 0.96), uSignalBright, 0.6) * fillStrip * 0.58;
  color += vec3(0.95, 0.98, 1.0) * topArc * 0.62;
  color += mix(uSignal, uSignalBright, sideSplit) * shockRing * (0.45 + fres * 0.9);

  float neckBoost = smoothstep(-0.35, -0.82, vWorldPos.y) * 0.22;
  float alpha = clamp(fres * 0.74 + keyStrip * 0.46 + fillStrip * 0.34 + topArc * 0.44 + shockRing * 0.28 + neckBoost + 0.02, 0.0, 0.92);
  gl_FragColor = vec4(color, alpha);
}`;

// Inner axial plasma spine + subtle core aura (unified bio-teal, alpha-safe additive)
const SPINE_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const SPINE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uShock;
uniform vec3 uSignalBright;
uniform vec3 uSignalDeep;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  float edge = pow(max(dot(vNormal, vView), 1e-4), 1.8);
  float vertical = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
  float wave = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * (1.8 + uEnergy * 2.5));
  float spineDelta = (vUv.y - uShock) * 7.0;
  float shock = uShock < 0.0 ? 0.0 : exp(-(spineDelta * spineDelta));
  vec3 col = mix(uSignalDeep, uSignalBright, smoothstep(0.15, 0.85, vUv.y * 0.65 + wave * 0.35));
  float alpha = edge * vertical * (0.14 + 0.18 * uEnergy + 0.06 * wave + shock * 0.55);
  gl_FragColor = vec4(col * (1.1 + shock * 1.4), alpha);
}`;

// Ionized vacuum motes inside the glass envelope
const MOTE_VERT = /* glsl */ `
attribute float aSeed;
attribute float aRadius;
attribute float aSpeed;
uniform float uTime;
uniform float uEnergy;
uniform float uShock;
uniform float uPixelRatio;
varying float vMix;
varying float vAlpha;
void main(){
  float angle = aSeed * 6.2831853 + uTime * aSpeed * (1.0 + uEnergy * 0.85);
  float yBase = position.y;
  float y = mod(yBase + 0.72 + uTime * (0.045 + aSeed * 0.06), 1.92) - 0.72;
  // Constrain motes strictly inside the bulb globe + neck cavity
  float ny = (y - 0.34) / 0.94;
  float bulbEnvelope = y > -0.35 ? sqrt(max(0.0, 1.0 - ny * ny)) * 0.78 : 0.33;
  float radial = min(aRadius, bulbEnvelope * 0.9);
  float moteDelta = (y - mix(-0.7, 1.15, uShock)) * 3.8;
  float push = uShock < 0.0 ? 0.0 : exp(-(moteDelta * moteDelta)) * 0.09;
  vec3 p = vec3(cos(angle) * (radial + push), y, sin(angle) * (radial + push));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float pulse = 0.5 + 0.5 * sin(uTime * (2.0 + aSeed * 3.5) + aSeed * 19.0);
  gl_PointSize = (1.8 + pulse * 2.2 + push * 18.0) * uPixelRatio * (4.6 / max(-mv.z, 1.0));
  vMix = fract(aSeed * 3.7 + pulse * 0.25);
  vAlpha = (0.35 + 0.45 * pulse + uEnergy * 0.2) * smoothstep(-0.76, -0.5, y) * smoothstep(1.24, 0.96, y);
}`;

const MOTE_FRAG = /* glsl */ `
uniform vec3 uSignalCore;
uniform vec3 uSignalMid;
varying float vMix;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float soft = pow(max(1.0 - d * 2.0, 1e-4), 2.2);
  vec3 col = mix(uSignalMid, uSignalCore, vMix);
  gl_FragColor = vec4(col * 1.45, soft * vAlpha);
}`;

// Alpha-safe volumetric core glow billboard (sits directly behind helix inside bulb)
const HALO_VERT = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const HALO_FRAG = /* glsl */ `
uniform float uEnergy;
uniform float uShock;
uniform vec3 uSignalMid;
uniform vec3 uSignalDeep;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float core = exp(-r * r * 3.2);
  float outer = exp(-r * r * 1.15);
  vec3 col = mix(uSignalDeep, uSignalMid, smoothstep(-0.55, 0.65, p.y));
  float alpha = (core * 0.28 + outer * 0.14) * (0.85 + 0.48 * uEnergy + (uShock >= 0.0 ? 0.35 * sin(uShock * 3.14159) : 0.0));
  gl_FragColor = vec4(col, alpha * smoothstep(1.0, 0.15, r));
}`;

/** Smooth continuous borosilicate bulb profile with exhaust seal pip and neck collar seat. */
function bulbProfile(): THREE.Vector2[] {
    const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.455, NECK_DATUM_Y),
        new THREE.Vector2(0.47, -0.78),
        new THREE.Vector2(0.475, -0.64),
        new THREE.Vector2(0.495, -0.50),
        new THREE.Vector2(0.545, -0.37),
    ];
    // Smooth globe arc sampled around center (0, 0.32), radius 0.90
    const samples = 44;
    const cy = 0.32;
    const R = 0.90;
    const startA = -Math.PI * 0.295;
    const endA = Math.PI * 0.455;
    for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const a = startA + t * (endA - startA);
        pts.push(new THREE.Vector2(Math.cos(a) * R, cy + Math.sin(a) * R));
    }
    // Delicate vacuum-tube exhaust seal pip at the crown
    pts.push(
        new THREE.Vector2(0.085, 1.245),
        new THREE.Vector2(0.048, 1.29),
        new THREE.Vector2(0.022, 1.32),
        new THREE.Vector2(0.0005, 1.328),
    );
    return pts;
}

/** Precision multi-stage machined base lathe profile starting flush at NECK_DATUM_Y. */
function baseProfile(): THREE.Vector2[] {
    return [
        new THREE.Vector2(0.001, -1.52),
        new THREE.Vector2(0.30, -1.52),
        new THREE.Vector2(0.355, -1.48), // bottom chamfer
        new THREE.Vector2(0.365, -1.43),
        new THREE.Vector2(0.34, -1.40), // telemetry LED recess groove
        new THREE.Vector2(0.385, -1.38),
        new THREE.Vector2(0.425, -1.34), // lower barrel step
        new THREE.Vector2(0.44, -1.10), // heatsink core barrel
        new THREE.Vector2(0.475, -1.075), // lower calibration bezel
        new THREE.Vector2(0.455, -1.055), // recessed seat for vermilion ring
        new THREE.Vector2(0.455, -1.005),
        new THREE.Vector2(0.495, -0.985), // upper calibration bezel
        new THREE.Vector2(0.515, -0.955), // bayonet flange bevel
        new THREE.Vector2(0.515, -0.87),
        new THREE.Vector2(0.495, -0.84),
        new THREE.Vector2(0.468, NECK_DATUM_Y), // grips outer glass rim cleanly
        new THREE.Vector2(0.405, NECK_DATUM_Y), // inner glass step
        new THREE.Vector2(0.385, -0.88),
        new THREE.Vector2(0.001, -0.88),
    ];
}

function helixCurve(phase: number): THREE.CatmullRomCurve3 {
    const pts: THREE.Vector3[] = [];
    const steps = 180;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = t * TURNS * Math.PI * 2 + phase;
        // Subtle inward pinch at ends so strands converge into cathode sockets cleanly
        const pinch = 0.78 + 0.22 * Math.sin(Math.PI * Math.min(1, t * 2.6)) * Math.min(1, (1 - t) * 4.5 + 0.45);
        const r = HELIX_R * (t < 0.08 ? 0.65 + (t / 0.08) * 0.35 : t > 0.94 ? 1 - ((t - 0.94) / 0.06) * 0.22 : pinch);
        pts.push(new THREE.Vector3(Math.cos(a) * r, HELIX_BOTTOM + t * (HELIX_TOP - HELIX_BOTTOM), Math.sin(a) * r));
    }
    return new THREE.CatmullRomCurve3(pts);
}

/** High-resolution procedural forged-carbon twill + micro-brushed roughness & bump textures. */
function makeCarbonMaps(): { roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
    const size = 256;
    const rCanvas = document.createElement("canvas");
    const bCanvas = document.createElement("canvas");
    rCanvas.width = bCanvas.width = size;
    rCanvas.height = bCanvas.height = size;
    const rCtx = rCanvas.getContext("2d")!;
    const bCtx = bCanvas.getContext("2d")!;
    const rImg = rCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const rand = seededRandom(hashString("syntinuum-carbon-v55"));

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const tile = ((x >> 3) + (y >> 3)) & 1;
            const fiber = tile === 0 ? Math.sin((x & 7) * 0.9) : Math.sin((y & 7) * 0.9);
            const brush = (rand() - 0.5) * 14;
            const rVal = Math.max(40, Math.min(240, Math.round(125 + (tile ? 34 : -26) + fiber * 22 + brush)));
            const bVal = Math.max(0, Math.min(255, Math.round(128 + (tile ? 38 : -38) + fiber * 36 + brush * 0.5)));
            const i = (y * size + x) * 4;
            rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rVal;
            rImg.data[i + 3] = 255;
            bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = bVal;
            bImg.data[i + 3] = 255;
        }
    }
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const configure = (canvas: HTMLCanvasElement) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 1.5);
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        return tex;
    };
    return { roughnessMap: configure(rCanvas), bumpMap: configure(bCanvas) };
}

function Sculpture() {
    const group = useRef<THREE.Group>(null);
    const strandRef = useRef<THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>>(null);
    const glassRef = useRef<THREE.Mesh<THREE.LatheGeometry, THREE.ShaderMaterial>>(null);
    const spineRef = useRef<THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>>(null);
    const motesRef = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
    const haloRef = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>(null);
    const telemetryRingRef = useRef<THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>>(null);
    const innerLightRef = useRef<THREE.PointLight>(null);
    const energySmoothed = useRef(0.18);
    const yawOffsetRef = useRef(0);

    const parts = useMemo(() => {
        const shellGeo = new THREE.LatheGeometry(bulbProfile(), 96);
        shellGeo.computeVertexNormals();

        const glassShaderMat = new THREE.ShaderMaterial({
            vertexShader: GLASS_VERT,
            fragmentShader: GLASS_FRAG,
            uniforms: {
                uEnergy: { value: 0.18 },
                uShock: { value: -1 },
                uSignalBright: { value: SIGNAL_BRIGHT },
                uSignalDeep: { value: SIGNAL_DEEP },
                uSignal: { value: SIGNAL },
            },
            transparent: true,
            depthWrite: false,
            side: THREE.FrontSide,
        });

        // Subtle thick inner bevel collar where glass seals into the anodized flange
        const glassLipGeo = new THREE.TorusGeometry(0.455, 0.022, 16, 72);
        const glassLipMat = new THREE.MeshPhysicalMaterial({
            color: "#dcecff",
            metalness: 0.05,
            roughness: 0.08,
            clearcoat: 1,
            clearcoatRoughness: 0.04,
            envMapIntensity: 2.0,
            transparent: true,
            opacity: 0.42,
        });

        // Twin double-helix curves + tube geometry
        const curveA = helixCurve(0);
        const curveB = helixCurve(Math.PI);
        const strandGeos = [curveA, curveB].map((c) => new THREE.TubeGeometry(c, 320, 0.032, 14, false));
        const strandMat = new THREE.ShaderMaterial({
            vertexShader: FILAMENT_VERT,
            fragmentShader: FILAMENT_FRAG,
            uniforms: {
                uTime: { value: 0 },
                uShock: { value: -1 },
                uEnergy: { value: 0.18 },
                uSignalBright: { value: SIGNAL_BRIGHT },
                uSignalDeep: { value: SIGNAL_DEEP },
                uSignalCore: { value: SIGNAL_CORE },
            },
            toneMapped: false,
        });

        // Base-pair rung bridges + exact-seated end-node socket spheres
        const rungGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 1, 8);
        const rungMat = new THREE.MeshBasicMaterial({ color: "#04b2bc", transparent: true, opacity: 0.65, toneMapped: false });
        const rungs = new THREE.InstancedMesh(rungGeo, rungMat, RUNG_COUNT);

        const nodeGeo = new THREE.SphereGeometry(0.024, 12, 10);
        const nodeMat = new THREE.MeshBasicMaterial({ color: "#17e8d9", toneMapped: false });
        const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, RUNG_COUNT * 2);

        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const identQ = new THREE.Quaternion();
        const unitScale = new THREE.Vector3(1, 1, 1);
        const up = new THREE.Vector3(0, 1, 0);
        const dir = new THREE.Vector3();
        const mid = new THREE.Vector3();
        const scale = new THREE.Vector3();

        for (let i = 0; i < RUNG_COUNT; i++) {
            const t = (i + 0.5) / RUNG_COUNT;
            const a = curveA.getPoint(t);
            const b = curveB.getPoint(t);
            dir.subVectors(b, a);
            const len = dir.length();
            mid.addVectors(a, b).multiplyScalar(0.5);
            q.setFromUnitVectors(up, dir.normalize());
            scale.set(1, len, 1);
            m.compose(mid, q, scale);
            rungs.setMatrixAt(i, m);

            m.compose(a, identQ, unitScale);
            nodes.setMatrixAt(i * 2, m);
            m.compose(b, identQ, unitScale);
            nodes.setMatrixAt(i * 2 + 1, m);
        }
        rungs.instanceMatrix.needsUpdate = true;
        nodes.instanceMatrix.needsUpdate = true;

        // Inner axial plasma spine
        const spineGeo = new THREE.CylinderGeometry(0.11, 0.14, HELIX_TOP - HELIX_BOTTOM + 0.16, 28, 1, true);
        const spineMat = new THREE.ShaderMaterial({
            vertexShader: SPINE_VERT,
            fragmentShader: SPINE_FRAG,
            uniforms: {
                uTime: { value: 0 },
                uEnergy: { value: 0.18 },
                uShock: { value: -1 },
                uSignalBright: { value: SIGNAL_BRIGHT },
                uSignalDeep: { value: SIGNAL_DEEP },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
        });

        // Alpha-safe volumetric halo behind helix core
        const haloGeo = new THREE.PlaneGeometry(2.35, 2.5);
        const haloMat = new THREE.ShaderMaterial({
            vertexShader: HALO_VERT,
            fragmentShader: HALO_FRAG,
            uniforms: {
                uEnergy: { value: 0.18 },
                uShock: { value: -1 },
                uSignalMid: { value: SIGNAL_MID },
                uSignalDeep: { value: SIGNAL_DEEP },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });

        // Internal cathode mounting stem & ceramic insulator so strands ground physically into the base
        const stemGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.28, 32);
        const stemMat = new THREE.MeshStandardMaterial({ color: "#101a2e", metalness: 0.85, roughness: 0.34 });
        const leadA = curveA.getPoint(0);
        const leadB = curveB.getPoint(0);
        const leadPinGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.34, 12);
        const leadPinMat = new THREE.MeshStandardMaterial({ color: "#4e6485", metalness: 0.94, roughness: 0.22 });

        // Top crown filament cap ring tying the top of the strands optically
        const crownRingGeo = new THREE.TorusGeometry(HELIX_R * 0.78, 0.011, 10, 48);
        const crownRingMat = new THREE.MeshStandardMaterial({ color: "#02cac8", metalness: 0.9, roughness: 0.25 });

        // Deterministic ionized motes orbiting inside the vacuum bulb
        const rand = seededRandom(hashString("syntinuum-motes-v55"));
        const mPos = new Float32Array(MOTE_COUNT * 3);
        const mSeed = new Float32Array(MOTE_COUNT);
        const mRad = new Float32Array(MOTE_COUNT);
        const mSpd = new Float32Array(MOTE_COUNT);
        for (let i = 0; i < MOTE_COUNT; i++) {
            mPos[i * 3] = 0;
            mPos[i * 3 + 1] = -0.68 + rand() * 1.85;
            mPos[i * 3 + 2] = 0;
            mSeed[i] = rand();
            mRad[i] = 0.08 + rand() * 0.56;
            mSpd[i] = (rand() > 0.5 ? 1 : -1) * (0.14 + rand() * 0.34);
        }
        const motesGeo = new THREE.BufferGeometry();
        motesGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
        motesGeo.setAttribute("aSeed", new THREE.BufferAttribute(mSeed, 1));
        motesGeo.setAttribute("aRadius", new THREE.BufferAttribute(mRad, 1));
        motesGeo.setAttribute("aSpeed", new THREE.BufferAttribute(mSpd, 1));
        const motesMat = new THREE.ShaderMaterial({
            vertexShader: MOTE_VERT,
            fragmentShader: MOTE_FRAG,
            uniforms: {
                uTime: { value: 0 },
                uEnergy: { value: 0.18 },
                uShock: { value: -1 },
                uPixelRatio: { value: Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2) },
                uSignalCore: { value: SIGNAL_CORE },
                uSignalMid: { value: SIGNAL_MID },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });

        // Multi-stage machined forged-carbon base
        const carbonMaps = makeCarbonMaps();
        const baseGeo = new THREE.LatheGeometry(baseProfile(), 72);
        baseGeo.computeVertexNormals();
        const baseMat = new THREE.MeshStandardMaterial({
            color: "#0e1a30",
            metalness: 0.88,
            roughness: 0.52,
            roughnessMap: carbonMaps.roughnessMap,
            bumpMap: carbonMaps.bumpMap,
            bumpScale: 0.015,
        });

        // Solid vermilion calibration ring seated tightly in the recessed groove (NEVER blended/blurred)
        const vermilionRingGeo = new THREE.TorusGeometry(0.478, 0.022, 16, 96);
        const vermilionRingMat = new THREE.MeshBasicMaterial({ color: VERMILION, toneMapped: false });

        // Machined micro-index dial ticks on the flange above the vermilion groove
        const tickGeo = new THREE.BoxGeometry(0.008, 0.042, 0.014);
        const tickMat = new THREE.MeshStandardMaterial({ color: "#8fa8cc", metalness: 0.9, roughness: 0.25 });
        const ticks = new THREE.InstancedMesh(tickGeo, tickMat, TICK_COUNT);
        for (let i = 0; i < TICK_COUNT; i++) {
            const a = (i / TICK_COUNT) * Math.PI * 2;
            const r = 0.517;
            q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
            const tall = i % 6 === 0 ? 1.4 : 0.8;
            m.compose(new THREE.Vector3(Math.cos(a) * r, -0.915, Math.sin(a) * r), q, new THREE.Vector3(1, tall, 1));
            ticks.setMatrixAt(i, m);
        }
        ticks.instanceMatrix.needsUpdate = true;

        // 16 instanced radial anodized heatsink fins around the cooling barrel
        const finGeo = new THREE.BoxGeometry(0.022, 0.20, 0.068);
        const finMat = new THREE.MeshStandardMaterial({ color: "#152544", metalness: 0.92, roughness: 0.3 });
        const fins = new THREE.InstancedMesh(finGeo, finMat, FIN_COUNT);
        for (let i = 0; i < FIN_COUNT; i++) {
            const a = (i / FIN_COUNT) * Math.PI * 2;
            const r = 0.448;
            q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
            m.compose(new THREE.Vector3(Math.cos(a) * r, -1.215, Math.sin(a) * r), q, new THREE.Vector3(1, 1, 1));
            fins.setMatrixAt(i, m);
        }
        fins.instanceMatrix.needsUpdate = true;

        // Subtle recessed lower bio-teal telemetry ring
        const telRingGeo = new THREE.TorusGeometry(0.36, 0.008, 10, 72);
        const telRingMat = new THREE.MeshBasicMaterial({ color: "#17e8d9", transparent: true, opacity: 0.55, toneMapped: false });

        return {
            shellGeo,
            glassShaderMat,
            glassLipGeo,
            glassLipMat,
            strandGeos,
            strandMat,
            rungs,
            rungGeo,
            rungMat,
            nodes,
            nodeGeo,
            nodeMat,
            spineGeo,
            spineMat,
            haloGeo,
            haloMat,
            stemGeo,
            stemMat,
            leadPinGeo,
            leadPinMat,
            leadA,
            leadB,
            crownRingGeo,
            crownRingMat,
            motesGeo,
            motesMat,
            baseGeo,
            baseMat,
            carbonMaps,
            vermilionRingGeo,
            vermilionRingMat,
            ticks,
            tickGeo,
            tickMat,
            fins,
            finGeo,
            finMat,
            telRingGeo,
            telRingMat,
        };
    }, []);

    useEffect(
        () => () => {
            const p = parts;
            [
                p.shellGeo,
                p.glassLipGeo,
                ...p.strandGeos,
                p.rungGeo,
                p.nodeGeo,
                p.spineGeo,
                p.haloGeo,
                p.stemGeo,
                p.leadPinGeo,
                p.crownRingGeo,
                p.motesGeo,
                p.baseGeo,
                p.vermilionRingGeo,
                p.tickGeo,
                p.finGeo,
                p.telRingGeo,
            ].forEach((g) => g.dispose());
            [
                p.glassShaderMat,
                p.glassLipMat,
                p.strandMat,
                p.rungMat,
                p.nodeMat,
                p.spineMat,
                p.haloMat,
                p.stemMat,
                p.leadPinMat,
                p.crownRingMat,
                p.motesMat,
                p.baseMat,
                p.vermilionRingMat,
                p.tickMat,
                p.finMat,
                p.telRingMat,
            ].forEach((mat) => mat.dispose());
            p.carbonMaps.roughnessMap.dispose();
            p.carbonMaps.bumpMap.dispose();
            p.rungs.dispose();
            p.nodes.dispose();
            p.ticks.dispose();
            p.fins.dispose();
        },
        [parts],
    );

    useFrame((state, delta) => {
        const g = group.current;
        if (!g) return;
        const t = state.clock.elapsedTime;
        const dt = Math.min(delta, 0.05);

        // Read live deterministic playback envelope (no CORS, zero React re-renders)
        const audio = audioStore.getState();
        const isPlaying = audio.status === "playing";
        const slug = audio.episode?.slug ?? "syntinuum-idle";
        const env = getEnvelope(isPlaying ? audio.currentTime : t, isPlaying, slug);
        energySmoothed.current = THREE.MathUtils.damp(energySmoothed.current, isPlaying ? env.level : 0.16 + env.bass * 0.08, 6, dt);
        const e = energySmoothed.current;

        const since = performance.now() - heroSignal.shockAt;
        const shock = since >= 0 && since < SHOCK_MS ? since / SHOCK_MS : -1;

        const uStrand = strandRef.current?.material.uniforms;
        if (uStrand) {
            uStrand.uTime.value = t;
            uStrand.uShock.value = shock;
            uStrand.uEnergy.value = e;
        }
        const uGlass = glassRef.current?.material.uniforms;
        if (uGlass) {
            uGlass.uShock.value = shock;
            uGlass.uEnergy.value = e;
        }
        const uSpine = spineRef.current?.material.uniforms;
        if (uSpine) {
            uSpine.uTime.value = t;
            uSpine.uShock.value = shock;
            uSpine.uEnergy.value = e;
        }
        const uMotes = motesRef.current?.material.uniforms;
        if (uMotes) {
            uMotes.uTime.value = t;
            uMotes.uShock.value = shock;
            uMotes.uEnergy.value = e;
            uMotes.uPixelRatio.value = state.gl.getPixelRatio();
        }
        const uHalo = haloRef.current?.material.uniforms;
        if (uHalo) {
            uHalo.uEnergy.value = e;
            uHalo.uShock.value = shock;
        }
        if (telemetryRingRef.current) {
            telemetryRingRef.current.material.opacity = isPlaying ? 0.55 + e * 0.45 : 0.35 + 0.15 * Math.sin(t * 2.0);
        }
        if (innerLightRef.current) {
            innerLightRef.current.intensity = 2.4 + e * 2.8 + (shock >= 0 ? 3.5 * Math.sin(shock * Math.PI) : 0);
        }

        // Idle spin + audio cadence + scroll dolly + damped pointer drag-to-inspect (springs back on release)
        const d = heroSignal.dolly;
        const recoil = shock >= 0 ? Math.sin(shock * Math.PI) * 0.14 : 0;
        const targetYaw = heroSignal.dragging ? heroSignal.dragYaw : 0;
        const targetPitch = heroSignal.dragging ? heroSignal.dragPitch : -state.pointer.y * 0.11;
        yawOffsetRef.current = THREE.MathUtils.damp(
            yawOffsetRef.current,
            targetYaw,
            heroSignal.dragging ? 12 : 4.5,
            dt,
        );
        g.rotation.y = t * (0.20 + (isPlaying ? 0.08 : 0)) + d * Math.PI + yawOffsetRef.current;
        g.position.z = THREE.MathUtils.damp(g.position.z, d * 1.45 - recoil, 6, dt);
        g.position.y = THREE.MathUtils.damp(g.position.y, 0.08 + Math.sin(t * 0.9) * 0.032, 4, dt);
        g.rotation.x = THREE.MathUtils.damp(
            g.rotation.x,
            targetPitch,
            heroSignal.dragging ? 12 : 4.5,
            dt,
        );
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, heroSignal.dragging ? 0 : -state.pointer.x * 0.08, 4.5, dt);

        // Subtle scroll-linked camera elevation as Act 1 scrolls out
        state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, -0.1 + d * 0.42, 6, dt);
        state.camera.lookAt(0, 0.08 + d * 0.08, 0);
    });

    return (
        <group ref={group} position={[0, 0.08, 0]} scale={0.96}>
            {/* Volumetric bio-electric halo behind the helix core */}
            <mesh ref={haloRef} geometry={parts.haloGeo} material={parts.haloMat} position={[0, 0.24, -0.35]} />

            {/* Internal cathode insulator core & lead rods */}
            <mesh geometry={parts.stemGeo} material={parts.stemMat} position={[0, -0.78, 0]} />
            <mesh geometry={parts.leadPinGeo} material={parts.leadPinMat} position={[parts.leadA.x * 0.85, -0.66, parts.leadA.z * 0.85]} />
            <mesh geometry={parts.leadPinGeo} material={parts.leadPinMat} position={[parts.leadB.x * 0.85, -0.66, parts.leadB.z * 0.85]} />
            <mesh geometry={parts.crownRingGeo} material={parts.crownRingMat} position={[0, HELIX_TOP, 0]} rotation={[Math.PI / 2, 0, 0]} />

            {/* Inner axial plasma spine */}
            <mesh ref={spineRef} geometry={parts.spineGeo} material={parts.spineMat} position={[0, (HELIX_TOP + HELIX_BOTTOM) / 2, 0]} />

            {/* Twin double-helix bio-electric filaments */}
            {parts.strandGeos.map((geo, i) => (
                <mesh key={i} ref={i === 0 ? strandRef : undefined} geometry={geo} material={parts.strandMat} />
            ))}
            <primitive object={parts.rungs} />
            <primitive object={parts.nodes} />

            {/* Orbiting ionized vacuum motes */}
            <points ref={motesRef} geometry={parts.motesGeo} material={parts.motesMat} />

            {/* Multi-stage machined forged-carbon broadcast base */}
            <mesh geometry={parts.baseGeo} material={parts.baseMat} />
            <primitive object={parts.ticks} />
            <primitive object={parts.fins} />
            <mesh geometry={parts.vermilionRingGeo} material={parts.vermilionRingMat} position={[0, -1.03, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh ref={telemetryRingRef} geometry={parts.telRingGeo} material={parts.telRingMat} position={[0, -1.39, 0]} rotation={[Math.PI / 2, 0, 0]} />

            {/* Thick glass seal lip + outer optical borosilicate envelope */}
            <mesh geometry={parts.glassLipGeo} material={parts.glassLipMat} position={[0, NECK_DATUM_Y + 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh ref={glassRef} geometry={parts.shellGeo} material={parts.glassShaderMat} renderOrder={2} />

            {/* Calibrated internal filament bounce illuminating the machined collar */}
            <pointLight ref={innerLightRef} position={[0, 0.1, 0]} color={SIGNAL_BRIGHT} intensity={2.6} distance={4.5} decay={2} />
            <pointLight position={[0, -0.55, 0.25]} color={SIGNAL_DEEP} intensity={1.8} distance={3.5} decay={2} />
        </group>
    );
}

export default function HelixCanvas({
    onReady,
    onContextLost,
    onContextRestored,
}: {
    onReady?: () => void;
    onContextLost?: () => void;
    onContextRestored?: () => void;
}) {
    const wrap = useRef<HTMLDivElement>(null);
    const canvasElRef = useRef<HTMLCanvasElement | null>(null);
    const [active, setActive] = useState(true);
    const callbacksRef = useRef({ onReady, onContextLost, onContextRestored });
    useEffect(() => {
        callbacksRef.current = { onReady, onContextLost, onContextRestored };
    }, [onReady, onContextLost, onContextRestored]);

    // Render only while on screen and while the tab is visible.
    useEffect(() => {
        const el = wrap.current;
        if (!el) return;
        let onScreen = true;
        const update = () => setActive(onScreen && document.visibilityState === "visible");
        const io = new IntersectionObserver(([e]) => {
            onScreen = e.isIntersecting;
            update();
        });
        io.observe(el);
        document.addEventListener("visibilitychange", update);
        return () => {
            io.disconnect();
            document.removeEventListener("visibilitychange", update);
        };
    }, []);

    // Cleanly detach WebGL context listeners on unmount so nothing leaks.
    const cleanupCtxRef = useRef<(() => void) | null>(null);
    useEffect(() => () => {
        cleanupCtxRef.current?.();
        cleanupCtxRef.current = null;
        canvasElRef.current = null;
    }, []);

    return (
        <div ref={wrap} className="absolute inset-0">
            <Canvas
                frameloop={active ? "always" : "never"}
                dpr={[1, 2]}
                camera={{ position: [0, -0.1, 5.25], fov: 34 }}
                gl={{
                    antialias: true,
                    alpha: true,
                    powerPreference: "high-performance",
                    toneMapping: THREE.ACESFilmicToneMapping,
                    toneMappingExposure: 1.12,
                }}
                onCreated={({ gl }) => {
                    cleanupCtxRef.current?.();
                    const canvas = gl.domElement;
                    canvasElRef.current = canvas;
                    const onLost = (e: Event) => {
                        e.preventDefault();
                        callbacksRef.current.onContextLost?.();
                    };
                    const onRestored = () => {
                        callbacksRef.current.onContextRestored?.();
                    };
                    canvas.addEventListener("webglcontextlost", onLost, false);
                    canvas.addEventListener("webglcontextrestored", onRestored, false);
                    cleanupCtxRef.current = () => {
                        canvas.removeEventListener("webglcontextlost", onLost, false);
                        canvas.removeEventListener("webglcontextrestored", onRestored, false);
                    };
                    requestAnimationFrame(() => callbacksRef.current.onReady?.());
                }}
                aria-hidden
            >
                {/* Studio broadcast softbox rig: unified bio-teal + cool-white grazing reflections */}
                <Environment resolution={256} frames={1}>
                    <Lightformer form="rect" color="#02cac8" intensity={5.2} position={[-4.5, 0.8, 1.5]} rotation-y={Math.PI / 2} scale={[2.6, 7, 1]} />
                    <Lightformer form="rect" color="#17e8d9" intensity={4.0} position={[4.5, 0.3, 1.2]} rotation-y={-Math.PI / 2} scale={[2.2, 6.5, 1]} />
                    <Lightformer form="ring" color="#f3f7ff" intensity={2.2} position={[0, 4.5, 2.2]} rotation-x={Math.PI / 2} scale={2.8} />
                    <Lightformer form="rect" color="#f3f7ff" intensity={1.8} position={[-1.8, -1.6, 4.0]} scale={[3, 0.4, 1]} />
                    <Lightformer form="rect" color="#0b152a" intensity={0.4} position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
                </Environment>
                <ambientLight intensity={0.18} color="#8ab8c4" />
                <directionalLight position={[-3.5, 3, 4]} intensity={1.25} color="#a8f0ee" />
                <directionalLight position={[4, 0.5, -2]} intensity={0.95} color="#17e8d9" />
                <Sculpture />
            </Canvas>
        </div>
    );
}
