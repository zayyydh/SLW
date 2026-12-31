import { useEffect, useRef, useState } from 'react';
import { approach } from './content/company';

const FS = `precision highp float;
uniform vec2 res,look;uniform float t,shape,hit;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float form(vec3 p,float k){
 if(k<.5) return length(p)-.95+.07*sin(4.*p.x+t)*sin(4.*p.y+t*1.3)*sin(4.*p.z);
 if(k<1.5){p.xz*=rot(p.y*1.1);return (abs(p.x)+abs(p.y)+abs(p.z)-1.35)*.5-.04;}
 if(k<2.5){vec3 q=abs(p)-vec3(.62);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.14;}
 p.yz*=rot(1.1);return length(vec2(length(p.xz)-.85,p.y))-.3;}
float map(vec3 p){
 p.yz*=rot(.35+look.y*.4);p.xz*=rot(t*.35+look.x*.8);
 float a=floor(shape),d=mix(form(p,a),form(p,min(a+1.,3.)),smoothstep(0.,1.,fract(shape)));
 return d+hit*.07*sin(length(p-vec3(0,0,1))*16.-t*16.);}
vec3 env(vec3 r){
 vec3 c=mix(vec3(.13,.1,.07),vec3(.3,.36,.52),smoothstep(-.3,.9,r.y));
 c+=vec3(1.,.96,.88)*2.2*smoothstep(.3,.95,dot(r,normalize(vec3(-.6,.7,-.5))));
 c+=vec3(.25,.48,1.)*1.6*smoothstep(.4,.98,dot(r,normalize(vec3(.9,.1,.2))));
 c+=vec3(1.,.72,.35)*.9*smoothstep(.12,0.,abs(r.y+.35))*smoothstep(-.2,.8,-r.z);
 c+=vec3(1.)*1.4*smoothstep(.04,0.,abs(r.x-.25))*smoothstep(-.1,.25,r.y);
 return c;}
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-res)/res.y;
 vec3 ro=vec3(0,0,-4),rd=normalize(vec3(uv,2.5));
 vec3 col;float alpha;
 float d=0.,h=1.;
 for(int i=0;i<90;i++){h=map(ro+rd*d);if(abs(h)<.001||d>7.)break;d+=h*.6;}
 if(d<7.&&abs(h)<.02){
  vec3 q=ro+rd*d;vec2 e=vec2(.002,0);
  vec3 n=normalize(vec3(map(q+e.xyy)-map(q-e.xyy),map(q+e.yxy)-map(q-e.yxy),map(q+e.yyx)-map(q-e.yyx)));
  float f=pow(1.-max(dot(n,-rd),0.),5.),ao=clamp(map(q+n*.25)/.25,.7,1.);
  col=env(reflect(rd,n))*mix(vec3(1.,.74,.36),vec3(1.),f)*ao;
 col=col/(1.+col*.35);col=pow(col,vec3(.9));alpha=1.;
 } else {
  float g=smoothstep(1.,0.,length(uv));alpha=g*g*.45;col=vec3(.12,.2,.45);
  if(rd.y<-.05){
   vec3 q=ro+rd*((-1.45-ro.y)/rd.y);float r=length(q.xz);
   float w=.14*exp(-r*r*.5)*smoothstep(-1.,-.7,uv.y);
   col=mix(col,vec3(.9,.65,.3),w/max(w+alpha,.001));alpha=min(1.,alpha+w);}}
 gl_FragColor=vec4(col*alpha,alpha);}`;
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';

export default function HyperrealismLiquidApproach({ motion }: { motion: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(0);
  const hitRef = useRef(0);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const viewRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef(!motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const runRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) { setFailed(true); return; }
    const compile = (type: number, source: string) => { const shader = gl.createShader(type); if (!shader) return null; gl.shaderSource(shader, source); gl.compileShader(shader); if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; } return shader; };
    const vertex = compile(gl.VERTEX_SHADER, VS); const fragment = compile(gl.FRAGMENT_SHADER, FS);
    if (!vertex || !fragment) { if (vertex) gl.deleteShader(vertex); if (fragment) gl.deleteShader(fragment); setFailed(true); return; }
    const program = gl.createProgram(); if (!program) return;
    gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program); gl.deleteShader(vertex); gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); setFailed(true); return; }
    const buffer = gl.createBuffer(); if (!buffer) { gl.deleteProgram(program); return; }
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const u = Object.fromEntries(['res','look','t','shape','hit'].map((name) => [name,gl.getUniformLocation(program,name)]));
    const look = [0,0]; let frame = 0; let visible = true; let last = 0; let time = 0; let shape = targetRef.current;
    const draw = () => { const scale = Math.min(window.devicePixelRatio||1,1100/(canvas.clientWidth||1)); const w=Math.max(1,Math.round(canvas.clientWidth*scale)); const h=Math.max(1,Math.round(canvas.clientHeight*scale)); if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);} gl.uniform2f(u.res,w,h);gl.uniform2f(u.look,look[0],look[1]);gl.uniform1f(u.t,time);gl.uniform1f(u.shape,shape);gl.uniform1f(u.hit,hitRef.current);gl.drawArrays(gl.TRIANGLES,0,3); };
    const stillDraw = () => { shape=activeRef.current; hitRef.current=0; draw(); };
    const loop = (now:number) => { if (!visible || stillRef.current) return; const dt=last?Math.min((now-last)/1000,1/30):1/60;last=now;time+=dt;shape+=(targetRef.current-shape)*.09;hitRef.current*=.96;draw();frame=requestAnimationFrame(loop); };
    const run = () => { cancelAnimationFrame(frame);last=0;if(stillRef.current||!visible)stillDraw();else frame=requestAnimationFrame(loop); };
    runRef.current = run;
    const resize = new ResizeObserver(() => { if(stillRef.current)stillDraw(); }); resize.observe(canvas);
    const observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run();});observer.observe(canvas);
    const onMove=(event:PointerEvent)=>{if(event.pointerType==='touch')return;const r=canvas.getBoundingClientRect();look[0]=(event.clientX-r.left)/r.width-.5;look[1]=(event.clientY-r.top)/r.height-.5;};
    canvas.addEventListener('pointermove',onMove);run();
    return ()=>{cancelAnimationFrame(frame);runRef.current=null;resize.disconnect();observer.disconnect();canvas.removeEventListener('pointermove',onMove);gl.deleteBuffer(buffer);gl.deleteProgram(program);};
  }, []);
  useEffect(() => { const reduced=window.matchMedia('(prefers-reduced-motion: reduce)'); const update=()=>{stillRef.current=!motion||reduced.matches;runRef.current?.();};update();reduced.addEventListener('change',update);return()=>reduced.removeEventListener('change',update); },[motion]);
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !('IntersectionObserver' in window)) return;
    const targets = Array.from(view.querySelectorAll<HTMLElement>('.hyper-liquid-title, .hyper-liquid-stage, .hyper-liquid-description, .hyper-liquid-steps'));
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        (entry.target as HTMLElement).dataset.scrollReveal = 'in';
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.15 });
    targets.forEach((target) => { target.dataset.scrollReveal = 'out'; observer.observe(target); });
    return () => { observer.disconnect(); targets.forEach((target) => delete target.dataset.scrollReveal); };
  }, []);
  // Scrolling is the only thing that changes the stage.
  useEffect(() => {
    const onScroll = () => {
      const track = trackRef.current;
      const view = track?.firstElementChild as HTMLElement | null;
      if (!track || !view) return;
      const travel = Math.max(1, track.offsetHeight - view.offsetHeight);
      const last = approach.length - 1;
      const x = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / travel)) * last;
      const step = Math.floor(x);
      // Hold each shape, then morph in the middle of the step.
      targetRef.current = step + Math.min(1, Math.max(0, (x - step - 0.2) / 0.6));
      const next = Math.round(x);
      if (next !== activeRef.current) {
        activeRef.current = next;
        hitRef.current = 0.6;
        setActive(next);
        if (stillRef.current) runRef.current?.();
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return <div ref={trackRef} className="hyper-liquid-approach">
    <div ref={viewRef} className="hyper-liquid-view">
      <h2 className="hyper-liquid-title">Our Approach</h2>
      {!failed && <canvas ref={canvasRef} role="img" aria-label="Morphing liquid metal object" />}
      <ol className="hyper-liquid-steps" aria-label="Our Approach stages">{approach.map((item, index) => <li key={item.id} aria-current={active === index ? 'step' : undefined}>{item.title}</li>)}</ol>
      <h3 className="hyper-liquid-stage">{approach[active].title}</h3>
      <p className="hyper-liquid-description" aria-live="polite">{approach[active].description}</p>
    </div>
  </div>;
}
