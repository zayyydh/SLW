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
        <ambientLight intensity={0.55} />
        <directionalLight position={[-2.5, 2.8, 3]} intensity={2.4} color="#ffffff" />
        <pointLight position={[0.9, -1.55, 2]} intensity={1.75} distance={5} color="#e4e0ff" />
        <WaterDrop tint={tint} motionEnabled={animate} pointer={pointer} />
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
    const taper = 1 - Math.max(0, normalizedY) * 0.19 + Math.max(0, -normalizedY) * 0.025;
    const organic = 1 + 0.012 * Math.sin(vertex.x * 5.2 + vertex.z * 3.8) * Math.cos(vertex.y * 4.6 - vertex.z * 2.7);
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

function WaterDrop({ tint, motionEnabled, pointer }: { tint: string; motionEnabled: boolean; pointer: React.MutableRefObject<THREE.Vector2> }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const targetTint = useRef(new THREE.Color(tint));
  const geometry = useMemo(createDropGeometry, []);
  const caustics = useMemo(() => ({ time: { value: 0 }, tint: { value: new THREE.Color(tint) } }), []);

  useEffect(() => { targetTint.current.set(tint); }, [tint]);

  const material = useMemo(() => {
    const water = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.035,
      metalness: 0,
      transmission: 1,
      thickness: 1.65,
      ior: 1.33,
      attenuationDistance: 3.6,
      attenuationColor: '#eef2ff',
      clearcoat: 0.82,
      clearcoatRoughness: 0.035,
      envMapIntensity: 0.78,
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
        '#include <emissivemap_fragment>\nfloat waterCaustic = smoothstep(0.78, 0.98, sin(normal.x * 7.0 + uWaterCausticTime) * sin(normal.y * 6.0 - uWaterCausticTime * 0.72));\ntotalEmissiveRadiance += uWaterCausticTint * waterCaustic * 0.035;',
      ).replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\nfloat waterRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);\ngl_FragColor.rgb *= mix(vec3(1.0), vec3(0.48, 0.56, 0.78), waterRim * 0.42);',
      );
    };
    water.customProgramCacheKey = () => 'synora-approach-water-caustics-v1';
    return water;
  }, [caustics]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    const water = materialRef.current;
    if (!mesh || !water) return;
    const blend = motionEnabled ? 1 - Math.exp(-delta * 3.8) : 1;
    water.attenuationColor.lerp(targetTint.current, blend);
    water.emissive.copy(water.attenuationColor).multiplyScalar(0.025);
    caustics.tint.value.copy(water.attenuationColor);
    caustics.time.value += motionEnabled ? delta * 0.35 : 0;
    const time = motionEnabled ? clock.elapsedTime : 0;
    mesh.position.y = Math.sin(time * 0.72) * 0.045;
    mesh.rotation.y = time * 0.16 + pointer.current.x * 0.11;
    mesh.rotation.x = Math.sin(time * 0.43) * 0.035 - pointer.current.y * 0.08;
    mesh.rotation.z = Math.sin(time * 0.54) * 0.022;
  });

  return (
    <mesh ref={meshRef} geometry={geometry} scale={[1, 1.06, 1]}>
      <primitive object={material} ref={materialRef} attach="material" />
    </mesh>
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
        fragmentShader="varying vec2 vUv; void main(){ vec2 p=(vUv-0.5)*2.0; float r=length(p*vec2(0.92,1.0)); float fade=1.0-smoothstep(0.18,0.76,r); float halo=exp(-dot(p,p)*2.8); vec3 pearl=vec3(0.97,0.97,1.0); vec3 lavender=vec3(0.72,0.68,0.94); vec3 tint=mix(pearl,lavender,smoothstep(0.05,0.9,r)); gl_FragColor=vec4(tint,fade*(0.16+halo*0.12)); }"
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
        fragmentShader="varying vec2 vUv; void main(){ float r=length((vUv-0.5)*2.0); float a=(1.0-smoothstep(0.18,1.0,r))*0.20; gl_FragColor=vec4(0.30,0.27,0.50,a); }"
      />
    </mesh>
  );
}

function StaticDroplet({ tint }: { tint: string }) {
  return <div className="approach-droplet-static" style={{ '--droplet-tint': tint } as CSSProperties} aria-hidden="true" />;
}
