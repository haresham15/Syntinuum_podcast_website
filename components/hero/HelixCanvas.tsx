import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { heroSignal } from "@/lib/hero/signal";

/* Client-only: loaded by HeroSculpture through next/dynamic (ssr: false).
 *
 * The Syntinuum sculpture: an obsidian-glass bulb (MeshPhysicalMaterial transmission) holding a
 * green/blue double-helix filament (custom curl-noise emission shader), a machined carbon base and a
 * solid vermilion calibration ring. One WebGL context for the whole page. The frame loop runs only
 * while the canvas is on screen and the tab is visible. Every geometry, material and texture made
 * here is disposed on unmount.
 */

const GREEN = new THREE.Color("#00f08c");
const BLUE = new THREE.Color("#0066ff");
const COBALT = "#2989ff";
const VERMILION = "#ff3b1d";

const HELIX_TOP = 1.05;
const HELIX_BOTTOM = -0.75;
const HELIX_R = 0.26;
const TURNS = 3;
const SHOCK_MS = 900;

// Ashima 3D simplex noise (MIT), used for the curl-like flow along the filament.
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

const VERT = /* glsl */ `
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

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uShock;   // 0..1 position of the pulse travelling up the filament; <0 = none
uniform vec3 uGreen;
uniform vec3 uBlue;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
${NOISE}
void main(){
  // Flow: two octaves of noise advected along the filament (uv.x runs bottom to top).
  float flow = snoise(vec3(vUv.x * 6.0 - uTime * 0.6, vPos.y * 2.0, uTime * 0.15));
  flow += 0.5 * snoise(vec3(vUv.x * 14.0 - uTime * 1.1, vPos.x * 3.0, uTime * 0.3));
  float k = smoothstep(-0.6, 0.9, flow);
  vec3 col = mix(uBlue, uGreen, k);
  float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.0);
  float band = uShock < 0.0 ? 0.0 : exp(-pow((vUv.x - uShock) * 9.0, 2.0));
  vec3 emission = col * (0.75 + 0.9 * k) + fres * mix(uBlue, uGreen, 0.5) * 0.9;
  emission += mix(uGreen, vec3(1.0), 0.35) * band * 2.2;
  gl_FragColor = vec4(emission, 1.0);
}`;

function bulbProfile(): THREE.Vector2[] {
    // Lathe profile (x = radius, y = height): globe, neck, then the collar the base sits on.
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
        const a = -Math.PI / 2 + (i / 40) * (Math.PI * 0.82);
        // from the top pole (a=-90deg) down around the globe
        const r = Math.cos(a) * 1.0;
        const y = 0.55 - Math.sin(a) * 1.0;
        pts.push(new THREE.Vector2(Math.max(0.0001, r), y));
    }
    pts.reverse();
    // neck
    pts.unshift(new THREE.Vector2(0.62, -0.45), new THREE.Vector2(0.48, -0.85), new THREE.Vector2(0.46, -1.0));
    return pts.sort((p, q) => q.y - p.y);
}

function helixCurve(phase: number): THREE.CatmullRomCurve3 {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const a = t * TURNS * Math.PI * 2 + phase;
        pts.push(new THREE.Vector3(Math.cos(a) * HELIX_R, HELIX_BOTTOM + t * (HELIX_TOP - HELIX_BOTTOM), Math.sin(a) * HELIX_R));
    }
    return new THREE.CatmullRomCurve3(pts);
}

/** Procedural forged-carbon weave as a roughness map (no image asset). */
function carbonTexture(): THREE.DataTexture {
    const n = 64;
    const data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            const weave = ((x + y) >> 3) % 2 === 0 ? (x - y) & 7 : (x + y) & 7;
            const v = 90 + weave * 14 + ((x * 31 + y * 17) % 9);
            const i = (y * n + x) * 4;
            data[i] = data[i + 1] = data[i + 2] = v;
            data[i + 3] = 255;
        }
    }
    const tex = new THREE.DataTexture(data, n, n);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    tex.needsUpdate = true;
    return tex;
}

function Sculpture() {
    const group = useRef<THREE.Group>(null);
    // Both strands share one material; it is reached through the mesh ref so frames never mutate memoized state.
    const strand = useRef<THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>>(null);
    const parts = useMemo(() => {
        const shellGeo = new THREE.LatheGeometry(bulbProfile(), 96);
        const strandGeos = [0, Math.PI].map((p) => new THREE.TubeGeometry(helixCurve(p), 320, 0.028, 12, false));
        const strandMat = new THREE.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: FRAG,
            uniforms: { uTime: { value: 0 }, uShock: { value: -1 }, uGreen: { value: GREEN }, uBlue: { value: BLUE } },
            toneMapped: false,
        });
        // Rungs between the strands, as one instanced mesh.
        const rungGeo = new THREE.CylinderGeometry(0.008, 0.008, HELIX_R * 2, 6);
        const rungMat = new THREE.MeshBasicMaterial({ color: COBALT, transparent: true, opacity: 0.55, toneMapped: false });
        const rungCount = 18;
        const rungs = new THREE.InstancedMesh(rungGeo, rungMat, rungCount);
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        for (let i = 0; i < rungCount; i++) {
            const t = (i + 0.5) / rungCount;
            const a = t * TURNS * Math.PI * 2;
            q.setFromEuler(new THREE.Euler(0, -a, Math.PI / 2));
            m.compose(new THREE.Vector3(0, HELIX_BOTTOM + t * (HELIX_TOP - HELIX_BOTTOM), 0), q, new THREE.Vector3(1, 1, 1));
            rungs.setMatrixAt(i, m);
        }
        const carbon = carbonTexture();
        const baseGeo = new THREE.CylinderGeometry(0.47, 0.36, 0.5, 64, 1);
        const baseMat = new THREE.MeshStandardMaterial({ color: "#0b1426", metalness: 0.85, roughness: 0.55, roughnessMap: carbon });
        const ringGeo = new THREE.TorusGeometry(0.5, 0.018, 12, 96);
        const ringMat = new THREE.MeshBasicMaterial({ color: VERMILION, toneMapped: false });
        return { shellGeo, strandGeos, strandMat, rungs, rungGeo, rungMat, carbon, baseGeo, baseMat, ringGeo, ringMat };
    }, []);

    useEffect(
        () => () => {
            const p = parts;
            [p.shellGeo, ...p.strandGeos, p.rungGeo, p.baseGeo, p.ringGeo].forEach((g) => g.dispose());
            [p.strandMat, p.rungMat, p.baseMat, p.ringMat].forEach((mat) => mat.dispose());
            p.carbon.dispose();
            p.rungs.dispose();
        },
        [parts],
    );

    useFrame((state, delta) => {
        const g = group.current;
        const uniforms = strand.current?.material.uniforms;
        if (!g || !uniforms) return;
        const t = state.clock.elapsedTime;
        uniforms.uTime.value = t;
        const since = performance.now() - heroSignal.shockAt;
        uniforms.uShock.value = since >= 0 && since < SHOCK_MS ? since / SHOCK_MS : -1;
        // Idle spin plus the scroll dolly: 180 degrees and a push toward the camera through the pin.
        const d = heroSignal.dolly;
        g.rotation.y = t * 0.18 + d * Math.PI;
        g.position.z = THREE.MathUtils.damp(g.position.z, d * 1.6, 6, delta);
        // Lean toward the pointer.
        g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -state.pointer.y * 0.12, 4, delta);
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -state.pointer.x * 0.08, 4, delta);
    });

    return (
        <group ref={group} position={[0, 0.05, 0]}>
            <mesh geometry={parts.shellGeo}>
                <meshPhysicalMaterial
                    color="#dfe9ff"
                    transmission={1}
                    roughness={0.08}
                    thickness={0.6}
                    ior={1.45}
                    attenuationColor={COBALT}
                    attenuationDistance={2.4}
                    clearcoat={1}
                    clearcoatRoughness={0.1}
                    envMapIntensity={1.4}
                    transparent
                    side={THREE.DoubleSide}
                />
            </mesh>
            {parts.strandGeos.map((geo, i) => (
                <mesh key={i} ref={i === 0 ? strand : undefined} geometry={geo} material={parts.strandMat} />
            ))}
            <primitive object={parts.rungs} />
            <mesh geometry={parts.baseGeo} material={parts.baseMat} position={[0, -1.25, 0]} />
            <mesh geometry={parts.ringGeo} material={parts.ringMat} position={[0, -0.98, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <pointLight position={[0, 0.2, 0]} color={GREEN} intensity={2.5} distance={3} />
        </group>
    );
}

export default function HelixCanvas({ onReady }: { onReady?: () => void }) {
    const wrap = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(true);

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

    return (
        <div ref={wrap} className="absolute inset-0">
            <Canvas
                frameloop={active ? "always" : "never"}
                dpr={[1, 1.75]}
                camera={{ position: [0, 0, 5.4], fov: 34 }}
                gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                onCreated={() => requestAnimationFrame(() => onReady?.())}
                aria-hidden
            >
                <Environment resolution={256} frames={1}>
                    <Lightformer form="rect" color={COBALT} intensity={4} position={[-4, 0.5, 1]} rotation-y={Math.PI / 2} scale={[3, 6, 1]} />
                    <Lightformer form="rect" color="#00f08c" intensity={3} position={[4, 0, 0.5]} rotation-y={-Math.PI / 2} scale={[2, 6, 1]} />
                    <Lightformer form="ring" color="#f3f7ff" intensity={1.2} position={[0, 4, 2]} scale={2} />
                </Environment>
                <ambientLight intensity={0.15} />
                <Sculpture />
            </Canvas>
        </div>
    );
}
