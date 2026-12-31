import { useEffect, useRef, useState } from 'react';

export type HallItem = { name: string; detail: string; photo: string };

const css = `
.mh{position:relative}
.mh-view{position:sticky;top:0;height:100vh;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:center}
.mh-light{position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 155deg at 50% -10%,transparent,rgba(230,189,102,.22) 25deg,transparent 50deg)}
.mh-title{position:relative;margin:0 0 12px}
.mh-stage{position:relative;width:100%;height:min(52vh,420px);perspective:1100px;transform-style:preserve-3d}
.mh-card{position:absolute;left:50%;top:0;width:min(250px,62vw);height:78%;margin-left:calc(min(250px,62vw) / -2);padding:0;border:1px solid rgba(230,189,102,.45);border-radius:18px;background:#14100a;cursor:pointer;transition:transform .6s cubic-bezier(.2,.8,.2,1),filter .6s,opacity .6s}
.mh-card img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:17px;display:block}
.mh-card .mh-mirror{position:absolute;top:calc(100% + 6px);left:0;height:45%;object-position:bottom;transform:scaleY(-1);opacity:.28;-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000)}
.mh-text{position:relative;text-align:center;max-width:min(520px,88vw);min-height:110px}
.mh-text h3{margin:8px 0 4px}.mh-text p{margin:0;opacity:.8;font-size:14px}
.mh-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.mh-grid img{width:100%;aspect-ratio:1;object-fit:cover;object-position:top;border-radius:16px}
@media(prefers-reduced-motion:no-preference){.mh-text{animation:mh-in .5s}}
@media(prefers-reduced-motion:reduce){.mh-card{transition:none}}
@keyframes mh-in{from{opacity:0;transform:translateY(12px)}}
`;

export default function MirrorHall({ title, items, motion = true }: { title: string; items: HallItem[]; motion?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const count = items.length;

  useEffect(() => {
    setStill(!motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [motion]);

  useEffect(() => {
    if (still) return;
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const travel = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / Math.max(1, travel)));
      setActive(Math.round(p * (count - 1)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [count, still]);

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el || count < 2) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / (count - 1)) * (el.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  if (!count) return null;
  if (still) {
    return (
      <div>
        <style>{css}</style>
        <h2>{title}</h2>
        <div className="mh-grid">
          {items.map((p) => (
            <div key={p.name}>
              <img src={p.photo} alt={p.name} />
              <h3>{p.name}</h3>
              <p>{p.detail}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const person = items[active] ?? items[0];
  return (
    <div ref={ref} className="mh" style={{ height: `${100 + (count - 1) * 60}vh` }}>
      <style>{css}</style>
      <div className="mh-view">
        <div className="mh-light" />
        <h2 className="mh-title">{title}</h2>
        <div className="mh-stage">
          {items.map((p, i) => {
            const d = i - active;
            const a = Math.abs(d);
            return (
              <button
                key={p.name}
                type="button"
                className="mh-card"
                aria-label={p.name}
                aria-current={d === 0}
                onClick={() => goTo(i)}
                style={{
                  transform: `translateX(${d * 72}%) translateZ(${-a * 160}px) rotateY(${Math.max(-1, Math.min(1, d)) * -38}deg)`,
                  filter: `brightness(${d ? 0.45 : 1.08})`,
                  opacity: a > 2 ? 0 : 1,
                  pointerEvents: a > 2 ? 'none' : 'auto',
                  zIndex: count - a,
                }}
              >
                <img src={p.photo} alt="" />
                <img className="mh-mirror" src={p.photo} alt="" />
              </button>
            );
          })}
        </div>
        <div className="mh-text" key={person.name} aria-live="polite">
          <h3>{person.name}</h3>
          <p>{person.detail}</p>
        </div>
      </div>
    </div>
  );
}