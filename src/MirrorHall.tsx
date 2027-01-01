import { useEffect, useRef, useState } from 'react';

export type HallItem = { name: string; detail: string; photo: string };

const css = `
.mh{position:relative}
.mh-view{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:center}
.mh-light{position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 155deg at 50% -10%,transparent,rgba(230,189,102,.22) 25deg,transparent 50deg)}
.mh-title{position:relative;margin:0 0 12px}
.mh-stage{position:relative;width:100%;height:min(52vh,420px);perspective:1100px;transform-style:preserve-3d}
.mh-card{position:absolute;left:50%;top:0;width:min(250px,62vw);height:78%;margin-left:calc(min(250px,62vw) / -2);padding:0;border:1px solid rgba(230,189,102,.45);border-radius:18px;background:#14100a;cursor:pointer;transition:transform .6s cubic-bezier(.2,.8,.2,1),filter .6s,opacity .6s}
.mh-card img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:17px;display:block}
.mh-card .mh-mirror{position:absolute;top:calc(100% + 6px);left:0;height:45%;object-position:bottom;transform:scaleY(-1);opacity:.28;-webkit-mask-image:linear-gradient(transparent,#000);mask-image:linear-gradient(transparent,#000)}
.mh-text{position:relative;text-align:center;max-width:min(520px,88vw);min-height:110px}
.mh-text h3{margin:8px 0 4px}.mh-text p{margin:0;opacity:.8;font-size:14px}
.mh-controls{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:12px;margin-top:10px;color:#F4F1E7;font:600 12px ui-monospace,monospace}
.mh-controls button{min-width:38px;min-height:36px;border:1px solid rgba(231,191,116,.55);border-radius:9px;color:#1B1711;background:#E7BF74;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
.mh-controls button:disabled{opacity:.45;cursor:default}.mh-controls button:focus-visible,.mh-skip:focus-visible{outline:2px solid #F4F1E7;outline-offset:3px}
.mh-counter{min-width:48px;text-align:center}.mh-skip{margin-left:8px;color:#E7BF74;text-underline-offset:3px;font:600 11px system-ui,sans-serif}
.mh.is-still .mh-view{position:relative;height:auto;min-height:0;overflow:visible;padding:32px 0}
.mh.is-still .mh-stage{height:min(42vh,340px)}.mh.is-still .mh-card{transition:none}
.mh.is-still .mh-text{animation:none}
@media(prefers-reduced-motion:no-preference){.mh:not(.is-still) .mh-text{animation:mh-in .5s}}
@media(prefers-reduced-motion:reduce){.mh-card{transition:none}}
@keyframes mh-in{from{opacity:0;transform:translateY(12px)}}
`;

export default function MirrorHall({ title, items, motion = true }: { title: string; items: HallItem[]; motion?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const count = items.length;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(!motion || preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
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

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(count - 1, index));
    if (still) {
      setActive(next);
      return;
    }
    const el = ref.current;
    if (!el || count < 2) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (next / (count - 1)) * (el.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  if (!count) return null;
  const person = items[active] ?? items[0];
  return (
    <div ref={ref} className={`mh${still ? ' is-still' : ''}`} style={still ? undefined : { height: `${100 + (count - 1) * 45}vh` }}>
      <style>{css}</style>
      <div className="mh-view">
        <div className="mh-light" aria-hidden="true" />
        <h2 className="mh-title">{title}</h2>
        <div className="mh-stage" aria-label={`${title} carousel`}>
          {items.map((item, index) => {
            const distance = index - active;
            const absoluteDistance = Math.abs(distance);
            const selected = distance === 0;
            return (
              <button
                key={item.name}
                type="button"
                className="mh-card"
                aria-label={`${item.name}${selected ? ', selected' : ''}`}
                aria-current={selected ? 'true' : undefined}
                onClick={() => goTo(index)}
                style={{
                  transform: still ? 'none' : `translateX(${distance * 72}%) translateZ(${-absoluteDistance * 160}px) rotateY(${Math.max(-1, Math.min(1, distance)) * -38}deg)`,
                  filter: still ? 'none' : `brightness(${distance ? 0.45 : 1.08})`,
                  opacity: still ? (selected ? 1 : 0) : (absoluteDistance > 2 ? 0 : 1),
                  pointerEvents: still ? (selected ? 'auto' : 'none') : (absoluteDistance > 2 ? 'none' : 'auto'),
                  zIndex: count - absoluteDistance,
                }}
              >
                <img src={item.photo} alt={selected ? `${item.name}, ${item.detail}` : ''} />
                <img className="mh-mirror" src={item.photo} alt="" />
              </button>
            );
          })}
        </div>
        <div className="mh-text" key={person.name} aria-live="polite">
          <h3>{person.name}</h3>
          <p>{person.detail}</p>
        </div>
        <div className="mh-controls" aria-label={`${title} controls`}>
          <button type="button" aria-label="Previous person" onClick={() => goTo(active - 1)} disabled={active === 0}>‹</button>
          <span className="mh-counter" aria-live="polite">{active + 1} / {count}</span>
          <button type="button" aria-label="Next person" onClick={() => goTo(active + 1)} disabled={active === count - 1}>›</button>
          <a className="mh-skip" href="#contact">Skip section</a>
        </div>
      </div>
    </div>
  );
}
