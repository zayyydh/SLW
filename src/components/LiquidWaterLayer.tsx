import { useEffect, useRef, useState } from 'react';

// Source photo: Pixabay user Desertrose7, water-ripples image (Pixabay Content License).
const WATER_TEXTURE_URL = '/assets/water.jpg';

const vertexSource = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision highp float;
  varying vec2 v_uv;
  uniform sampler2D u_water;
  uniform float u_time;
  uniform float u_reveal;
  uniform float u_scroll;

  void main() {
    vec2 uv = v_uv;
    float x = uv.x;
    float phase = u_time * 0.9 + u_scroll * 1.45;
    vec2 flow = vec2(u_time * 0.009, -u_time * 0.012);
    vec2 texUv = clamp(uv * vec2(0.92, 0.92) + flow, vec2(0.015), vec2(0.985));
    float height = texture2D(u_water, texUv).r;
    vec2 detailUv = clamp(uv + vec2(-u_time * 0.003, u_time * 0.002), vec2(0.015), vec2(0.985));
    float detail = texture2D(u_water, detailUv).r;
    float leftHeight = texture2D(u_water, clamp(texUv - vec2(0.003, 0.0), vec2(0.015), vec2(0.985))).r;
    float rightHeight = texture2D(u_water, clamp(texUv + vec2(0.003, 0.0), vec2(0.015), vec2(0.985))).r;
    float downHeight = texture2D(u_water, clamp(texUv - vec2(0.0, 0.003), vec2(0.015), vec2(0.985))).r;
    float upHeight = texture2D(u_water, clamp(texUv + vec2(0.0, 0.003), vec2(0.015), vec2(0.985))).r;

    float center = 0.20 + 0.28 * smoothstep(0.36, 0.98, x)
      + 0.068 * sin(x * 5.0 + phase)
      + 0.018 * sin(x * 9.2 - phase * 1.24)
      + 0.022 * sin(x * 3.1 + u_scroll * 6.2831853);
    float width = 0.080 + 0.016 * (0.5 + 0.5 * sin(x * 5.3 - phase * 0.64));
    float refraction = (height - 0.5) * 0.052 + (detail - 0.5) * 0.022;
    float distanceFromCenter = abs(uv.y - center + refraction);
    float body = 1.0 - smoothstep(width * 0.68, width * 1.32, distanceFromCenter);
    float inner = 1.0 - smoothstep(width * 0.18, width * 0.72, distanceFromCenter);
    float rim = smoothstep(width * 0.62, width * 1.04, distanceFromCenter) * body;
    float motionShift = -0.024 * cos(x * 5.0 + phase);
    float trailDistance = abs(uv.y - (center + motionShift) + refraction);
    float motionBlur = (1.0 - smoothstep(width * 0.96, width * 1.58, trailDistance)) * 0.13;

    vec3 normal = normalize(vec3((leftHeight - rightHeight) * 5.2, (downHeight - upHeight) * 5.2, 1.0));
    vec3 lightDirection = normalize(vec3(-0.38, 0.56, 0.74));
    float specular = pow(max(dot(reflect(-lightDirection, normal), vec3(0.0, 0.0, 1.0)), 0.0), 30.0);
    float fresnel = pow(1.0 - normal.z, 2.0);
    float causticField = sin(uv.x * 39.0 + uv.y * 26.0 + height * 10.0 + phase * 0.62);
    float caustics = pow(max(causticField, 0.0), 6.0) * body * 0.22;
    float revealStagger = x * 0.68 + (0.5 + 0.5 * sin(x * 9.0 + height * 8.0)) * 0.22;
    float reveal = smoothstep(revealStagger - 0.065, revealStagger + 0.065, u_reveal);

    vec3 iceBlue = vec3(0.20, 0.36, 0.88);
    vec3 pearl = vec3(0.98, 0.99, 1.0);
    vec3 lavender = vec3(0.55, 0.34, 0.95);
    vec3 colour = mix(iceBlue, pearl, 0.24 + height * 0.40);
    colour = mix(colour, lavender, (0.20 + detail * 0.28) * body);
    colour += vec3(0.34, 0.52, 1.0) * (fresnel * 0.40 + caustics);
    colour += vec3(0.42, 0.52, 0.96) * motionBlur;
    colour += vec3(1.0) * specular * 1.15;

    float alpha = (body * (0.38 + height * 0.32)
      + inner * (0.12 + detail * 0.20)
      + rim * 0.24
      + specular * body * 0.46
      + caustics
      + motionBlur * 0.30) * reveal;
    gl_FragColor = vec4(colour, clamp(alpha, 0.0, 0.78));
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

/** WebGL water texture/shader with the existing lightweight SVG as fallback. */
export function LiquidWaterLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shaderReady, setShaderReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) return;

    let disposed = false;
    let frameId = 0;
    let startTime = 0;
    let revealStart = 0;
    let texture: WebGLTexture | null = null;
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let resizeObserver: ResizeObserver | null = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    const shell = canvas.closest('.site-shell');
    const image = new Image();

    const imageTexture = gl.createTexture();
    if (!imageTexture) return;
    texture = imageTexture;
    program = createProgram(gl);
    buffer = gl.createBuffer();
    if (!program || !buffer) {
      if (program) gl.deleteProgram(program);
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteTexture(imageTexture);
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const timeLocation = gl.getUniformLocation(program, 'u_time');
    const revealLocation = gl.getUniformLocation(program, 'u_reveal');
    const scrollLocation = gl.getUniformLocation(program, 'u_scroll');
    const textureLocation = gl.getUniformLocation(program, 'u_water');

    const getScrollProgress = () => {
      const scrollRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, window.scrollY / scrollRange));
    };

    const draw = (seconds: number, reveal: number, scroll: number) => {
      if (disposed) return;
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35);
      const width = Math.max(1, Math.round(bounds.width * pixelRatio));
      const height = Math.max(1, Math.round(bounds.height * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (textureLocation) gl.uniform1i(textureLocation, 0);
      if (timeLocation) gl.uniform1f(timeLocation, seconds);
      if (revealLocation) gl.uniform1f(revealLocation, reveal);
      if (scrollLocation) gl.uniform1f(scrollLocation, scroll);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const shouldAnimate = () => !reduceMotion.matches
      && !coarsePointer.matches
      && !shell?.classList.contains('motion-off')
      && !document.documentElement.classList.contains('motion-disabled')
      && document.visibilityState === 'visible';

    const animate = (now: number) => {
      if (!shouldAnimate()) {
        draw(0, 1, 0);
        frameId = 0;
        return;
      }
      const revealProgress = Math.min(1, (now - revealStart) / 1900);
      const easedReveal = revealProgress * revealProgress * (3.0 - 2.0 * revealProgress);
      draw((now - startTime) / 1000, easedReveal, getScrollProgress());
      frameId = window.requestAnimationFrame(animate);
    };

    const syncMotion = () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      if (shouldAnimate()) {
        startTime = performance.now();
        frameId = window.requestAnimationFrame(animate);
      } else {
        draw(0, 1, 0);
      }
    };

    const onTextureLoad = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      revealStart = performance.now();
      setShaderReady(true);
      syncMotion();
    };

    image.onload = onTextureLoad;
    image.onerror = () => { if (!disposed) setShaderReady(false); };
    image.src = WATER_TEXTURE_URL;

    const onVisibilityChange = () => syncMotion();
    const onContextLost = (event: Event) => {
      event.preventDefault();
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      if (!disposed) setShaderReady(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    reduceMotion.addEventListener('change', syncMotion);
    coarsePointer.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const motionObserver = shell ? new MutationObserver(syncMotion) : null;
    if (shell && motionObserver) motionObserver.observe(shell, { attributes: true, attributeFilter: ['class'] });
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => { if (image.complete && image.naturalWidth) syncMotion(); });
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', syncMotion);
    }

    return () => {
      disposed = true;
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      motionObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      reduceMotion.removeEventListener('change', syncMotion);
      coarsePointer.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', syncMotion);
      if (texture) gl.deleteTexture(texture);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
    };
  }, []);

  return (
    <div className="liquid-water-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="liquid-water-canvas" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: shaderReady ? 'block' : 'none', pointerEvents: 'none' }} />
      {!shaderReady && (
        <svg className="liquid-water-svg" viewBox="0 0 1600 760" preserveAspectRatio="none" role="presentation">
          <defs>
            <linearGradient id="liquid-ribbon-body" x1="0%" y1="0%" x2="100%" y2="12%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
              <stop offset="18%" stopColor="#C7C5FF" stopOpacity="0.36" />
              <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0.76" />
              <stop offset="58%" stopColor="#A9BFFF" stopOpacity="0.48" />
              <stop offset="76%" stopColor="#D9C8FF" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="liquid-ribbon-core" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9DB8FF" stopOpacity="0.06" />
              <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="56%" stopColor="#8CB4FF" stopOpacity="0.32" />
              <stop offset="78%" stopColor="#D7BFFF" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="liquid-ribbon-highlight" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="26%" stopColor="#FFFFFF" stopOpacity="0.48" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="67%" stopColor="#C5D8FF" stopOpacity="0.74" />
              <stop offset="88%" stopColor="#FFFFFF" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <filter id="liquid-ribbon-soft-shadow" x="-15%" y="-70%" width="130%" height="240%">
              <feGaussianBlur stdDeviation="17" />
            </filter>
            <filter id="liquid-ribbon-edge-glow" x="-12%" y="-80%" width="124%" height="260%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>
          <g className="water-flow water-flow-main">
            <path d="M 620 830 C 770 760 860 680 1010 625 C 1160 570 1270 625 1380 535 C 1480 455 1560 440 1710 475" fill="none" stroke="#5C45C9" strokeWidth="158" strokeLinecap="round" opacity=".18" filter="url(#liquid-ribbon-soft-shadow)" />
            <path d="M 620 830 C 770 760 860 680 1010 625 C 1160 570 1270 625 1380 535 C 1480 455 1560 440 1710 475" fill="none" stroke="url(#liquid-ribbon-body)" strokeWidth="132" strokeLinecap="round" opacity=".82" />
            <path d="M 620 830 C 770 760 860 680 1010 625 C 1160 570 1270 625 1380 535 C 1480 455 1560 440 1710 475" fill="none" stroke="url(#liquid-ribbon-core)" strokeWidth="82" strokeLinecap="round" opacity=".88" />
            <path d="M 620 830 C 770 760 860 680 1010 625 C 1160 570 1270 625 1380 535 C 1480 455 1560 440 1710 475" fill="none" stroke="url(#liquid-ribbon-highlight)" strokeWidth="5" strokeLinecap="round" opacity=".98" />
            <path d="M 620 830 C 770 760 860 680 1010 625 C 1160 570 1270 625 1380 535 C 1480 455 1560 440 1710 475" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="110 520" opacity=".95" className="water-specular-travel" filter="url(#liquid-ribbon-edge-glow)" />
          </g>
        </svg>
      )}

      <span className="water-droplet water-droplet-one" />
      <span className="water-droplet water-droplet-two" />
      <span className="water-droplet water-droplet-three" />
    </div>
  );
}
