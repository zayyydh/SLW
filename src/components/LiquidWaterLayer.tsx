/** One restrained liquid-glass ribbon, kept to the identity-card side of the hero. */
export function LiquidWaterLayer() {
  return (
    <div className="liquid-water-layer" aria-hidden="true">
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

        {/* All strokes share one continuous path: they form one ribbon, not separate waves. */}
        <g className="water-flow water-flow-main">
          <path
            d="M 690 760 C 825 650 865 525 1010 470 C 1148 418 1240 470 1355 360 C 1450 270 1540 250 1700 300"
            fill="none" stroke="#7069C8" strokeWidth="142" strokeLinecap="round" opacity=".10" filter="url(#liquid-ribbon-soft-shadow)"
          />
          <path
            d="M 690 760 C 825 650 865 525 1010 470 C 1148 418 1240 470 1355 360 C 1450 270 1540 250 1700 300"
            fill="none" stroke="url(#liquid-ribbon-body)" strokeWidth="112" strokeLinecap="round" opacity=".54"
          />
          <path
            d="M 690 760 C 825 650 865 525 1010 470 C 1148 418 1240 470 1355 360 C 1450 270 1540 250 1700 300"
            fill="none" stroke="url(#liquid-ribbon-core)" strokeWidth="68" strokeLinecap="round" opacity=".62"
          />
          <path
            d="M 690 760 C 825 650 865 525 1010 470 C 1148 418 1240 470 1355 360 C 1450 270 1540 250 1700 300"
            fill="none" stroke="url(#liquid-ribbon-highlight)" strokeWidth="3.2" strokeLinecap="round" opacity=".82"
          />
          <path
            d="M 690 760 C 825 650 865 525 1010 470 C 1148 418 1240 470 1355 360 C 1450 270 1540 250 1700 300"
            fill="none" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" strokeDasharray="110 520" opacity=".74" className="water-specular-travel" filter="url(#liquid-ribbon-edge-glow)"
          />
        </g>
      </svg>

      <span className="water-droplet water-droplet-one" />
      <span className="water-droplet water-droplet-two" />
      <span className="water-droplet water-droplet-three" />
    </div>
  );
}
