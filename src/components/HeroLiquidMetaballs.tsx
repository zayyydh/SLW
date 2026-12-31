import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

type Props = { motionEnabled: boolean };

const vertexShader = `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

// Clear water: see-through centre, bright rim, sharp highlights.
const fragmentShader = `
  uniform vec3 tint;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float rim = pow(1.0 - facing, 2.2);
    float spark = pow(max(dot(n, normalize(vec3(-0.45, 0.7, 0.75))), 0.0), 70.0);
    float glow = pow(max(dot(n, normalize(vec3(0.3, -0.8, 0.5))), 0.0), 6.0);
    vec3 col = mix(tint * 0.35, tint, rim) + rim * 0.45 + glow * tint * 0.7 + spark;
    float alpha = clamp(0.14 + rim * 0.8 + glow * 0.35 + spark, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

export default function HeroLiquidMetaballs({ motionEnabled }: Props) {
  const color = '#45e6f2';
  const motion = motionEnabled;
  const hostRef = useRef<HTMLDivElement>(null);
  const tintRef = useRef(new THREE.Color(color));

  useEffect(() => {
    tintRef.current.set(color);
  }, [color]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return; // no WebGL: the hero simply shows without water
    }
    const mobile = window.matchMedia('(max-width: 700px)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = motion && !reduced;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.6));
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    camera.position.z = 8;
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      uniforms: { tint: { value: tintRef.current } },
    });
    const water = new MarchingCubes(mobile ? 48 : 72, material, false, false, 60000);
    water.isolation = 80;
    scene.add(water);

    const count = mobile ? 9 : 14;
    const blobs = Array.from({ length: count }, (_, i) => ({
      phase: i / count,
      speed: 0.028 + (i % 3) * 0.009, // unequal speeds make blobs meet and split
      radius: 0.09 + ((i * 7) % 5) * 0.022,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      started: false,
    }));

    let aspect = 1;
    let half = 1;
    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      aspect = w / h;
      half = Math.max(aspect, 1);
      camera.left = -aspect;
      camera.right = aspect;
      camera.updateProjectionMatrix();
      water.scale.setScalar(half);
    };

    const pointer = { x: 0, y: 0, active: false };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 * aspect - aspect;
      pointer.y = 1 - ((e.clientY - r.top) / r.height) * 2;
      pointer.active = Math.abs(pointer.x) <= aspect && Math.abs(pointer.y) <= 1;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    let time = 0;
    const draw = (dt: number) => {
      time += dt;
      water.reset();
      for (const b of blobs) {
        const t = (b.phase + time * b.speed) % 1;
        const fade = Math.min(1, Math.sin(Math.PI * t) * 2.4); // no popping at the ends
        const size = Math.min(1, aspect);
        const tx = (t * 2 - 1) * aspect * 0.88;
        const ty =
          (Math.sin(t * Math.PI * 2.2 + time * 0.35) * 0.34 +
            Math.sin(time * 1.3 + b.phase * 21) * 0.09) * size;
        if (!b.started || Math.abs(tx - b.x) > aspect) {
          Object.assign(b, { x: tx, y: ty, vx: 0, vy: 0, started: true });
        }
        // Underdamped spring: the liquid overshoots, then settles.
        let ax = (tx - b.x) * 34 - b.vx * 5;
        let ay = (ty - b.y) * 34 - b.vy * 5;
        if (pointer.active) {
          const dx = pointer.x - b.x;
          const dy = pointer.y - b.y;
          const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 0.75);
          ax += dx * pull * 70;
          ay += dy * pull * 70;
        }
        b.vx += ax * dt;
        b.vy += ay * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        const r = (b.radius * size * fade) / (2 * half); // radius in grid units
        if (r > 0.004) {
          water.addBall(b.x / (2 * half) + 0.5, b.y / (2 * half) + 0.5, 0.5, 92 * r * r, 12);
        }
      }
      water.update();
      renderer.render(scene, camera);
    };

    let frame = 0;
    let last = 0;
    let visible = true;
    const loop = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      draw(dt);
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (animate && visible) frame = requestAnimationFrame(loop);
    };

    const sizes = new ResizeObserver(() => {
      resize();
      draw(0);
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    resize();
    draw(0);
    sizes.observe(host);
    seen.observe(host);
    if (animate) {
      renderer.domElement.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    }
    run();

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      renderer.domElement.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      water.geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [motion]);

  return (
    <div
      ref={hostRef}
      className="hero-liquid-metaballs"
      aria-hidden="true"
      style={{ width: '100%', height: '100%', minHeight: 320, pointerEvents: 'auto' }}
    />
  );
}



