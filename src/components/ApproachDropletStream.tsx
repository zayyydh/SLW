import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

type Props = { tint: string; motionEnabled: boolean; description: string };

export function HeroLiquidMetaballs({ motionEnabled }: { motionEnabled: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const pointer = useRef(new THREE.Vector2(10, 10));
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const node = host.current;
    if (!node || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const animate = visible && motionEnabled && !reduced;
  return <div ref={host} className="hero-liquid-metaballs" aria-hidden="true"
    onPointerMove={(event) => {
      if (!animate || event.pointerType !== 'mouse') return;
      const r = event.currentTarget.getBoundingClientRect();
      pointer.current.set(((event.clientX - r.left) / r.width - .5) * 3.1, (.5 - (event.clientY - r.top) / r.height) * 2.1);
    }} onPointerLeave={() => pointer.current.set(10, 10)}>
    <Canvas dpr={[1, 1.25]} frameloop={animate ? 'always' : 'demand'} camera={{ position: [0, 0, 4.2], fov: 40 }} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
      <StreamEnvironment /><ambientLight intensity={.2} /><directionalLight position={[-2.5, 2.8, 3]} intensity={1.2} color="#fff" /><pointLight position={[.8, -1.3, 2]} intensity={.65} color="#74f5ff" />
      <LiquidMetaballs motion={animate} pointer={pointer} />
    </Canvas>
  </div>;
}

function LiquidMetaballs({ motion, pointer }: { motion: boolean; pointer: React.MutableRefObject<THREE.Vector2> }) {
  const ref = useRef<MarchingCubes>(null);
  const spring = useRef(Array.from({ length: 7 }, () => new THREE.Vector3()));
  const velocity = useRef(Array.from({ length: 7 }, () => new THREE.Vector3()));
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .025, transmission: 1, thickness: 2.2, ior: 1.33, attenuationDistance: 1.25, attenuationColor: '#66eefa', clearcoat: .8, clearcoatRoughness: .025, envMapIntensity: .65, emissive: '#38d9f3', emissiveIntensity: .035 }), []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }, delta) => {
    const surface = ref.current;
    if (!surface) return;
    const dt = Math.min(delta, 1 / 30);
    const time = motion ? clock.elapsedTime : 0;
    surface.reset();
    surface.isolation = 80;
    for (let i = 0; i < spring.current.length; i++) {
      const phase = time * .36 + i * (Math.PI * 2 / spring.current.length);
      const base = new THREE.Vector3(-.55 + Math.cos(phase) * .54, Math.sin(phase) * .37, Math.sin(phase * .7) * .08);
      const dx = pointer.current.x - base.x; const dy = pointer.current.y - base.y;
      const distance = Math.hypot(dx, dy); const pull = motion ? 1 - THREE.MathUtils.smoothstep(distance, .12, .95) : 0;
      const target = base.clone().add(new THREE.Vector3(dx * pull * .42, dy * pull * .42, 0));
      const pos = spring.current[i]; const vel = velocity.current[i];
      if (motion) {
        vel.addScaledVector(target.clone().sub(pos).multiplyScalar(24).addScaledVector(vel, -7.5), dt);
        pos.addScaledVector(vel, dt);
      } else { pos.copy(base); vel.set(0, 0, 0); }
      const radius = .19 + Math.min(vel.length() * .025, .07);
      surface.addBall(.5 + pos.x * .28, .5 + pos.y * .32, .5 + pos.z * .2, radius,  .62);
    }
    surface.update();
  });
  return <primitive ref={ref} object={new MarchingCubes(28, material, true, true, 10000)} resolution={28} />;
}
const DROPLETS: Array<{ size: number; shape: [number, number, number]; phase: number }> = [
  { size: .19, shape: [1, 1, 1], phase: 0.00 }, { size: .145, shape: [.82, 1.2, .84], phase: .12 },
  { size: .115, shape: [1, .76, .9], phase: .24 }, { size: .17, shape: [.76, 1.35, .8], phase: .36 },
  { size: .105, shape: [1.12, .86, 1], phase: .49 }, { size: .15, shape: [.85, 1.15, .9], phase: .61 },
  { size: .125, shape: [1.14, .82, .9], phase: .74 }, { size: .18, shape: [.8, 1.28, .85], phase: .87 },
];

export default function ApproachDropletStream({ tint, motionEnabled, description }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const pointer = useRef(new THREE.Vector2(10, 10));
  const [revealed, setRevealed] = useState(false);
  const [revealPoint, setRevealPoint] = useState({ x: 50, y: 50 });
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const node = host.current;
    if (!node || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const animate = visible && motionEnabled && !reduced;
  useEffect(() => {
    if (!revealed) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setRevealed(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [revealed]);
  const revealAt = (clientX: number, clientY: number) => {
    const bounds = host.current?.getBoundingClientRect();
    if (!bounds) return;
    setRevealPoint({ x: ((clientX - bounds.left) / bounds.width) * 100, y: ((clientY - bounds.top) / bounds.height) * 100 });
    setRevealed(true);
  };
  return <div ref={host} className="approach-stream-stage" role="img" aria-label="Eight translucent water droplets drifting along a curved stream"
    onPointerMove={(event) => {
      if (!animate || event.pointerType !== 'mouse') return;
      const bounds = event.currentTarget.getBoundingClientRect();
      pointer.current.set(((event.clientX - bounds.left) / bounds.width - .5) * 3.2, (.5 - (event.clientY - bounds.top) / bounds.height) * 2.35);
    }}
    onPointerLeave={() => pointer.current.set(10, 10)}
    onClick={(event) => { if (!revealed) revealAt(event.clientX, event.clientY); }}>
    <Canvas aria-hidden="true" dpr={[1, 1.35]} frameloop={animate ? 'always' : 'demand'} camera={{ position: [0, 0, 4.2], fov: 40 }} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
      <StreamEnvironment />
      <ambientLight intensity={0.24} />
      <directionalLight position={[-2.5, 2.8, 3]} intensity={1.35} color="#ffffff" />
      <pointLight position={[0.9, -1.55, 2]} intensity={0.62} distance={5} color="#e4e0ff" />
      <StreamDrops tint={tint} motion={animate} pointer={pointer} revealed={revealed} />
    </Canvas>
    <span className={`approach-stream-ripple ${revealed ? 'is-open' : ''}`} style={{ left: `${revealPoint.x}%`, top: `${revealPoint.y}%` }} aria-hidden="true" />
    {revealed && <div className="approach-stream-reveal" role="region" aria-label="Approach stage description" tabIndex={-1}>
      <button type="button" className="approach-stream-close" onClick={(event) => { event.stopPropagation(); setRevealed(false); }} aria-label="Close stage description">Close</button>
      <p>{description}</p>
    </div>}
  </div>;
}

function StreamEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const previous = scene.environment;
    const generator = new THREE.PMREMGenerator(gl);
    const env = generator.fromScene(new RoomEnvironment(), 0.04);
    generator.dispose();
    scene.environment = env.texture;
    return () => { scene.environment = previous; env.dispose(); };
  }, [gl, scene]);
  return <mesh position={[0, 0, -1.7]}><planeGeometry args={[7, 4]} /><shaderMaterial transparent depthWrite={false} uniforms={{ tint: { value: new THREE.Color('#102938') } }} vertexShader="varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}" fragmentShader="uniform vec3 tint; varying vec2 vUv; void main(){float r=length((vUv-.5)*vec2(1.1,1.4)); float a=(1.0-smoothstep(.08,.8,r))*.55; vec3 c=mix(vec3(.025,.055,.09),tint,smoothstep(.1,.9,vUv.y)); gl_FragColor=vec4(c,a);}" /> </mesh>;
}

function StreamDrops({ tint, motion, pointer, revealed }: { tint: string; motion: boolean; pointer: React.MutableRefObject<THREE.Vector2>; revealed: boolean }) {
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const offsets = useRef(DROPLETS.map(() => new THREE.Vector3()));
  const velocities = useRef(DROPLETS.map(() => new THREE.Vector3()));
  const shared = useMemo(() => {
    const geometry = new THREE.SphereGeometry(1, 48, 40);
    const pos = geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const taper = 1 - Math.max(0, v.y) * .075 + Math.max(0, -v.y) * .012;
      pos.setXYZ(i, v.x * taper, v.y + .035 * (1 - v.y * v.y), v.z * taper);
    }
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .035, transmission: 1, thickness: 2.1, ior: 1.33, attenuationDistance: 1.7, attenuationColor: tint, clearcoat: .64, clearcoatRoughness: .035, envMapIntensity: .36, emissive: tint, emissiveIntensity: .018 });
    return { geometry, material };
  }, []);
  useEffect(() => { shared.material.attenuationColor.set(tint); shared.material.emissive.set(tint); }, [tint, shared]);
  useEffect(() => () => { shared.geometry.dispose(); shared.material.dispose(); }, [shared]);
  useFrame(({ clock }, delta) => {
    const t = motion ? (clock.elapsedTime % 10) / 10 : .5;
    const dt = Math.min(delta, 1 / 30);
    DROPLETS.forEach((drop, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      const phase = (t + drop.phase) % 1;
      const x = -1.72 + phase * 3.44;
      const wave = Math.sin(phase * Math.PI * 2);
      const y = .20 + .43 * wave + Math.sin(phase * 18 + i * 2.3) * .045;
      const baseX = x;
      const baseY = y;
      const offset = offsets.current[i];
      const velocity = velocities.current[i];
      if (motion) {
        const dx = pointer.current.x - baseX;
        const dy = pointer.current.y - baseY;
        const distance = Math.hypot(dx, dy);
        const pull = 1 - THREE.MathUtils.smoothstep(distance, .12, .9);
        const targetX = distance > .0001 ? (dx / distance) * .24 * pull : 0;
        const targetY = distance > .0001 ? (dy / distance) * .24 * pull : 0;
        // Per-droplet damped spring keeps the attraction local and returns each drop to its stream path.
        velocity.x += ((targetX - offset.x) * 26 - velocity.x * 8) * dt;
        velocity.y += ((targetY - offset.y) * 26 - velocity.y * 8) * dt;
        offset.x += velocity.x * dt;
        offset.y += velocity.y * dt;
        if (revealed) {
          const gather = i === 0 ? 0 : .65;
          const flowTarget = i === 0 ? 0 : (1 - gather);
          const flowX = (1 - flowTarget) * (pointer.current.x - baseX);
          const flowY = (1 - flowTarget) * (pointer.current.y - baseY);
          velocity.x += ((flowX - offset.x) * 15 - velocity.x * 6) * dt;
          velocity.y += ((flowY - offset.y) * 15 - velocity.y * 6) * dt;
          offset.x += velocity.x * dt;
          offset.y += velocity.y * dt;
        }
      } else {
        offset.set(0, 0, 0);
        velocity.set(0, 0, 0);
      }
      mesh.position.set(baseX + offset.x, baseY + offset.y, .08 + Math.cos(phase * Math.PI * 2) * .08);
      mesh.rotation.z = motion ? Math.sin(phase * Math.PI * 2 + i) * .18 : 0;
      const size = drop.size * (1 + Math.sin(phase * Math.PI * 2 + i * 1.7) * .035);
      const stretch = 1 + Math.min(velocity.length() * .06, .12);
      mesh.scale.set(size * drop.shape[0] * stretch, size * drop.shape[1] / Math.sqrt(stretch), size * drop.shape[2] / Math.sqrt(stretch));
    });
  });
  return <group>{DROPLETS.map((drop, i) => <mesh key={i} ref={(node) => { refs.current[i] = node; }} geometry={shared.geometry} material={shared.material} scale={drop.shape} />)}</group>;
}
