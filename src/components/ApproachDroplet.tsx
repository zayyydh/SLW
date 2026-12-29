import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type ApproachDropletProps = {
  tint: string;
  motionEnabled: boolean;
};

export default function ApproachDroplet({ tint, motionEnabled }: ApproachDropletProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pointer = useRef(new THREE.Vector2());
  const tapWobble = useRef(0);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const animate = motionEnabled && visible && !reducedMotion;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    const element = stageRef.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fallback = <StaticDroplet tint={tint} />;

  return (
    <div
      ref={stageRef}
      className="approach-droplet-canvas"
      onPointerMove={(event) => {
        if (!animate || event.pointerType !== 'mouse') return;
        const bounds = event.currentTarget.getBoundingClientRect();
        pointer.current.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 2, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2);
      }}
      onPointerDown={(event) => {
        if (animate && event.pointerType === 'touch') tapWobble.current += 1.8;
      }}
      onPointerLeave={() => pointer.current.set(0, 0)}
    >
      <Canvas
        aria-hidden="true"
        fallback={fallback}
        frameloop={animate ? 'always' : 'demand'}
        dpr={[1, 1.4]}
        camera={{ position: [0, 0, 3.35], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      >
        <RoomReflections />
        <Backdrop />
        <SoftShadow />
        <ambientLight intensity={0.24} />
        <directionalLight position={[-2.5, 2.8, 3]} intensity={1.35} color="#ffffff" />
        <pointLight position={[0.9, -1.55, 2]} intensity={0.62} distance={5} color="#e4e0ff" />
        <WaterDrop tint={tint} motionEnabled={animate} pointer={pointer} tapWobble={tapWobble} />
      </Canvas>
    </div>
  );
}

function RoomReflections() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const previousEnvironment = scene.environment;
    const generator = new THREE.PMREMGenerator(gl);
    const environment = generator.fromScene(new RoomEnvironment(), 0.04);
    generator.dispose();
    scene.environment = environment.texture;
    return () => {
      scene.environment = previousEnvironment;
      environment.dispose();
    };
  }, [gl, scene]);

  return null;
}

function createDropGeometry() {
  const geometry = new THREE.SphereGeometry(0.73, 96, 80);
  const positions = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index);
    const normalizedY = vertex.y / 0.73;
    const taper = 1 - Math.max(0, normalizedY) * 0.075 + Math.max(0, -normalizedY) * 0.012;
    const organic = 1 + 0.006 * Math.sin(vertex.x * 5.2 + vertex.z * 3.8) * Math.cos(vertex.y * 4.6 - vertex.z * 2.7);
    positions.setXYZ(
      index,
      vertex.x * taper * organic,
      vertex.y + 0.035 * (1 - normalizedY * normalizedY),
      vertex.z * taper * organic,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

function WaterDrop({ tint, motionEnabled, pointer, tapWobble }: { tint: string; motionEnabled: boolean; pointer: React.MutableRefObject<THREE.Vector2>; tapWobble: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const targetTint = useRef(new THREE.Color(tint));
  const springPosition = useRef(new THREE.Vector3());
  const springVelocity = useRef(new THREE.Vector3());
  const springTarget = useRef(new THREE.Vector3());
  const wobble = useRef(0);
  const wobbleVelocity = useRef(0);
  const geometry = useMemo(createDropGeometry, []);
  const caustics = useMemo(() => ({ time: { value: 0 }, tint: { value: new THREE.Color(tint) } }), []);

  useEffect(() => { targetTint.current.set(tint); }, [tint]);

  const material = useMemo(() => {
    const water = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.035,
      metalness: 0,
      transmission: 1,
      thickness: 2.1,
      ior: 1.33,
      attenuationDistance: 1.7,
      attenuationColor: '#e5e0fa',
      clearcoat: 0.64,
      clearcoatRoughness: 0.035,
      envMapIntensity: 0.36,
      emissive: '#ffffff',
      emissiveIntensity: 0.014,
    });
    water.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterCausticTime = caustics.time;
      shader.uniforms.uWaterCausticTint = caustics.tint;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nuniform float uWaterCausticTime;\nuniform vec3 uWaterCausticTint;',
      ).replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat waterCaustic = smoothstep(0.72, 0.98, sin(normal.x * 7.0 + uWaterCausticTime) * sin(normal.y * 6.0 - uWaterCausticTime * 0.72));\nfloat lowerCaustic = (1.0 - smoothstep(-0.9, -0.2, normal.y)) * waterCaustic;\ntotalEmissiveRadiance += uWaterCausticTint * waterCaustic * 0.045 + vec3(0.78, 0.75, 1.0) * lowerCaustic * 0.055;',
      ).replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\nfloat waterRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);\ngl_FragColor.rgb *= mix(vec3(1.0), vec3(0.48, 0.56, 0.78), waterRim * 0.42);',
      );
    };
    water.customProgramCacheKey = () => 'synora-approach-water-caustics-v2';
    return water;
  }, [caustics]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useEffect(() => {
    if (motionEnabled) tapWobble.current += 0.95;
  }, [tint, motionEnabled, tapWobble]);

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    const mesh = meshRef.current;
    const water = materialRef.current;
    if (!group || !mesh || !water) return;
    const frameDelta = Math.min(delta, 1 / 20);
    const blend = motionEnabled ? 1 - Math.exp(-frameDelta * 3.8) : 1;
    water.attenuationColor.lerp(targetTint.current, blend);
    water.emissive.copy(water.attenuationColor).multiplyScalar(0.025);
    caustics.tint.value.copy(water.attenuationColor);
    caustics.time.value += motionEnabled ? frameDelta * 0.42 : 0;
    const time = motionEnabled ? clock.elapsedTime : 0;
    let attraction = 0;
    if (motionEnabled) {
      const distance = pointer.current.length();
      attraction = 1 - THREE.MathUtils.smoothstep(distance, 0, 1.65);
      const target = springTarget.current.set(
        pointer.current.x * 0.72 * attraction,
        pointer.current.y * 0.72 * attraction + Math.sin(time * 0.72) * 0.045,
        0,
      );
      if (target.length() > 0.56) target.setLength(0.56);

      // Damped spring integration in seconds keeps the response stable across refresh rates.
      const acceleration = target.sub(springPosition.current).multiplyScalar(27).addScaledVector(springVelocity.current, -8.5);
      springVelocity.current.addScaledVector(acceleration, frameDelta);
      springPosition.current.addScaledVector(springVelocity.current, frameDelta);

      wobbleVelocity.current += tapWobble.current;
      tapWobble.current = 0;
      wobbleVelocity.current += -wobble.current * 26 * frameDelta - wobbleVelocity.current * 7.5 * frameDelta;
      wobble.current += wobbleVelocity.current * frameDelta;
    } else {
      springPosition.current.set(0, 0, 0);
      springVelocity.current.set(0, 0, 0);
      wobble.current = 0;
      wobbleVelocity.current = 0;
      tapWobble.current = 0;
    }

    group.position.copy(springPosition.current);
    group.rotation.z = motionEnabled ? wobble.current * 0.045 : 0;
    const speed = springVelocity.current.length();
    const stretch = motionEnabled ? 1 + Math.min(speed * 0.035 + pointer.current.length() * attraction * 0.025, 0.075) : 1;
    mesh.scale.set(stretch, 1 / Math.sqrt(stretch), 1 / Math.sqrt(stretch));
    mesh.rotation.y = motionEnabled ? time * 0.12 + pointer.current.x * 0.055 : 0;
    mesh.rotation.x = motionEnabled ? Math.sin(time * 0.43) * 0.025 - pointer.current.y * 0.045 : 0;
    const direction = speed > 0.002 ? Math.atan2(springVelocity.current.y, springVelocity.current.x) : 0;
    mesh.rotation.z = motionEnabled ? direction + Math.sin(time * 0.54) * 0.018 + wobble.current * 0.08 : 0;
  });

  return (
    <group ref={groupRef}>
      <mesh ref={meshRef} geometry={geometry} scale={[1, 1.02, 1]}>
        <primitive object={material} ref={materialRef} attach="material" />
      </mesh>
    </group>
  );
}

function Backdrop() {
  return (
    <mesh position={[0, 0, -1.55]}>
      <planeGeometry args={[4.8, 4.8]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader="varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }"
        fragmentShader="varying vec2 vUv; void main(){ vec2 p=(vUv-0.5)*2.0; float r=length(p*vec2(0.92,1.0)); float fade=1.0-smoothstep(0.16,0.83,r); float halo=exp(-dot(p,p)*2.3); vec3 pearl=vec3(0.75,0.72,0.89); vec3 lavender=vec3(0.48,0.43,0.67); vec3 tint=mix(pearl,lavender,smoothstep(0.05,0.88,r)); gl_FragColor=vec4(tint,fade*(0.31+halo*0.14)); }"
      />
    </mesh>
  );
}

function SoftShadow() {
  return (
    <mesh position={[0, -0.92, -0.75]} scale={[1.28, 0.22, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader="varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }"
        fragmentShader="varying vec2 vUv; void main(){ vec2 p=(vUv-0.5)*2.0; float r=length(p); float shadow=(1.0-smoothstep(0.12,1.0,r))*0.16; float caustic=exp(-p.x*p.x*7.0)*exp(-pow((p.y+0.38)*5.0,2.0))*0.15; gl_FragColor=vec4(0.37,0.31,0.60,shadow+caustic); }"
      />
    </mesh>
  );
}

function StaticDroplet({ tint }: { tint: string }) {
  return <div className="approach-droplet-static" style={{ '--droplet-tint': tint } as CSSProperties} aria-hidden="true" />;
}
