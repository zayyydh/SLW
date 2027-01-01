import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ImageWithSkeleton, SkeletonScreen } from './components/SkeletonScreen';
import { useScrollMotion } from './useScrollMotion';
import { LiquidWaterLayer } from './components/LiquidWaterLayer';
import { Magnetic } from './components/Magnetic';
import MirrorHall from './MirrorHall';
import { approach, company, contact, leaders, projects, team, type ProjectItem } from './content/company';

type AccentTheme = 'violet' | 'blue';
type ThemeStyle = 'liquid-glass' | 'professional-light' | 'midnight-dark' | 'aurora' | 'sunset' | 'neumorphism' | 'brutalism' | 'bento-grid' | 'hyperrealism' | '3d-interface';
type AppearanceSettings = {
  themeStyle: ThemeStyle;
  theme: 'light' | 'dark';
  accent: AccentTheme;
  glassBlur: number;
  glassOpacity: number;
  motion: boolean;
};

const DEFAULT_SETTINGS: AppearanceSettings = {
  themeStyle: 'liquid-glass',
  theme: 'light',
  accent: 'violet',
  glassBlur: 22,
  glassOpacity: 0.62,
  motion: true,
};

const NAV_ITEMS = [
  { id: 'about', label: 'About' },
  { id: 'approach', label: 'Approach' },
  { id: 'projects', label: 'Projects' },
  { id: 'people', label: 'People' },
  { id: 'contact', label: 'Contact' },
];
const BENTO_NAV_ITEMS = [
  { id: 'home', label: 'Company' },
  { id: 'projects', label: 'Projects' },
  { id: 'approach', label: 'Approach' },
  { id: 'people', label: 'People' },
  { id: 'contact', label: 'Contact' },
];
const HYPERREALISM_DOCK_ITEMS = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'projects', label: 'Projects', icon: '▦' },
  { id: 'approach', label: 'Approach', icon: '◇' },
  { id: 'people', label: 'People', icon: '◉' },
  { id: 'contact', label: 'Contact', icon: '↗' },
];

const ApproachDroplet = lazy(() => import('./components/ApproachDroplet'));
const HyperrealismLiquidApproach = lazy(() => import('./HyperrealismLiquidApproach'));
const HeroLiquidMetaballs = lazy(() => import('./components/HeroLiquidMetaballs'));
const APPROACH_TINTS = ['#648DFF', '#9366EB', '#55B8A5', '#D5A45B'];
const THEME_STYLES: ThemeStyle[] = ['liquid-glass', 'professional-light', 'midnight-dark', 'aurora', 'sunset', 'neumorphism', 'brutalism', 'bento-grid', 'hyperrealism', '3d-interface'];
const GLASS_THEME_STYLES: ThemeStyle[] = ['liquid-glass', 'aurora', 'sunset', 'hyperrealism'];

function isThemeStyle(value: unknown): value is ThemeStyle {
  return THEME_STYLES.includes(value as ThemeStyle);
}

function themeStyleDescription(style: ThemeStyle) {
  const descriptions: Record<ThemeStyle, string> = {
    'liquid-glass': 'Animated gradient with frosted glass surfaces.',
    'professional-light': 'Warm white surfaces with indigo accents.',
    'midnight-dark': 'Near black surfaces with emerald accents.',
    aurora: 'Teal and navy glass with a soft northern glow.',
    sunset: 'Warm orange and red glass with a slow color drift.',
    neumorphism: 'Soft clay surfaces with raised and inset shading.',
    brutalism: 'Hard black borders, a visible grid, and mono type.',
    'bento-grid': 'Minimal white tiles in a modular project layout.',
    hyperrealism: 'Dark premium glass with gold light and deep shadows.',
    '3d-interface': 'Cyan game interface with raised controls.',
  };
  return descriptions[style];
}

function approachTintForTheme(style: ThemeStyle, activeIndex: number) {
  if (style === 'midnight-dark') return '#50E3A4';
  if (style === 'professional-light') return '#5965C9';
  if (style === 'aurora') return '#69E3CC';
  if (style === 'sunset') return '#FF835D';
  if (style === 'neumorphism') return '#A87560';
  if (style === 'brutalism') return '#242424';
  if (style === 'bento-grid') return '#5570C2';
  if (style === 'hyperrealism') return '#E6BF73';
  if (style === '3d-interface') return '#45E8F2';
  return APPROACH_TINTS[activeIndex];
}

function readSettings(): AppearanceSettings {
  try {
    const stored = window.localStorage.getItem('synora-glass-settings');
    const parsed = stored ? JSON.parse(stored) as Partial<AppearanceSettings> : {};
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      themeStyle: isThemeStyle(parsed.themeStyle) ? parsed.themeStyle : 'liquid-glass',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      accent: parsed.accent === 'blue' ? 'blue' : 'violet',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function GlassSite() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppearanceSettings>(readSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [activeApproach, setActiveApproach] = useState(0);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [hyperDockVisible, setHyperDockVisible] = useState(true);
  const hyperDockFocused = useRef(false);
  const hyperDockScrollingUp = useRef(false);
  const [dockReplay, setDockReplay] = useState(0);
  const [dockAnimation, setDockAnimation] = useState('');
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const glassControlsEnabled = GLASS_THEME_STYLES.includes(settings.themeStyle);
  const headerNavItems = settings.themeStyle === 'bento-grid' ? BENTO_NAV_ITEMS : NAV_ITEMS;
  const settingsButton = useRef<HTMLButtonElement>(null);
  const closeSettingsButton = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLElement>(null);
  const activeSettingsTrigger = useRef<HTMLButtonElement | null>(null);
  const mobileMenuButton = useRef<HTMLButtonElement>(null);

  useScrollMotion(ready && settings.motion, settings.themeStyle);

  const cssVars = useMemo(() => ({
    '--glass-blur': `${settings.glassBlur}px`,
    '--glass-alpha': settings.glassOpacity.toString(),
  }) as CSSProperties, [settings.glassBlur, settings.glassOpacity]);

  useEffect(() => {
    let cancelled = false;
    const minimumDisplay = new Promise<void>((resolve) => window.setTimeout(resolve, 650));
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 4200));
    const fontsReady = 'fonts' in document ? document.fonts.ready.then(() => undefined).catch(() => undefined) : Promise.resolve();
    const criticalImagesReady = new Promise<void>((resolve) => {
      const images = Array.from(document.querySelectorAll<HTMLImageElement>('img[data-critical="true"]'));
      if (images.length === 0) { resolve(); return; }
      let remaining = images.length;
      const done = () => { remaining -= 1; if (remaining <= 0) resolve(); };
      images.forEach((image) => {
        if (image.complete) { done(); return; }
        image.addEventListener('load', done, { once: true });
        image.addEventListener('error', done, { once: true });
      });
    });

    Promise.race([Promise.all([fontsReady, criticalImagesReady]).then(() => undefined), timeout])
      .then(() => minimumDisplay)
      .then(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.themeStyle = settings.themeStyle;
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.accent = settings.accent;
    const themeColors: Record<ThemeStyle, string> = {
      'liquid-glass': settings.theme === 'dark' ? '#17122A' : '#EDF0F8',
      'professional-light': '#f7f7f4',
      'midnight-dark': '#030806',
      aurora: '#071b2c',
      sunset: '#3b1d27',
      neumorphism: '#e3e0dc',
      brutalism: '#f3f1ec',
      'bento-grid': '#f7f8fa',
      hyperrealism: '#090a0d',
      '3d-interface': '#061521',
    };
    const themeColor = themeColors[settings.themeStyle];
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', themeColor);
    document.documentElement.style.setProperty('--glass-blur', `${settings.glassBlur}px`);
    document.documentElement.style.setProperty('--glass-alpha', settings.glassOpacity.toString());
    document.documentElement.classList.toggle('motion-disabled', !settings.motion);
    try { window.localStorage.setItem('synora-glass-settings', JSON.stringify(settings)); } catch { /* local settings are optional */ }
  }, [settings]);

  useEffect(() => {
    const items = settings.themeStyle === 'bento-grid' ? BENTO_NAV_ITEMS : settings.themeStyle === 'hyperrealism' ? HYPERREALISM_DOCK_ITEMS : NAV_ITEMS;
    const sections = items.map((item) => document.getElementById(item.id)).filter((item): item is HTMLElement => Boolean(item));
    if (settings.themeStyle === 'hyperrealism') {
      const updateActiveSection = () => {
        const marker = window.innerHeight * 0.38;
        const current = sections.find((section) => {
          const bounds = section.getBoundingClientRect();
          return bounds.top <= marker && bounds.bottom > marker;
        });
        const nearest = current ?? sections.reduce<HTMLElement | null>((best, section) => {
          const distance = Math.abs(section.getBoundingClientRect().top - marker);
          return !best || distance < Math.abs(best.getBoundingClientRect().top - marker) ? section : best;
        }, null);
        if (nearest) setActiveSection(nearest.id);
      };
      updateActiveSection();
      window.addEventListener('scroll', updateActiveSection, { passive: true });
      window.addEventListener('resize', updateActiveSection);
      return () => {
        window.removeEventListener('scroll', updateActiveSection);
        window.removeEventListener('resize', updateActiveSection);
      };
    }
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-18% 0px -58% 0px', threshold: [0, 0.12, 0.3, 0.55] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [ready, settings.themeStyle]);

  useEffect(() => {
    let previousY = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      if (y < previousY - 3) hyperDockScrollingUp.current = true;
      else if (y > previousY + 3) hyperDockScrollingUp.current = false;
      if (!hyperDockFocused.current) setHyperDockVisible(y >= 80 && hyperDockScrollingUp.current);
      previousY = y;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    const update = () => setHeaderScrolled(window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const frame = window.requestAnimationFrame(() => closeSettingsButton.current?.focus());
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSettingsOpen(false);
        window.requestAnimationFrame(() => (activeSettingsTrigger.current ?? settingsButton.current)?.focus());
        return;
      }
      if (event.key === 'Tab' && settingsPanelRef.current) {
        const focusable = Array.from(settingsPanelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href]'));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('keydown', onKeyDown); };
  }, [settingsOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileMenuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const updateSettings = (changes: Partial<AppearanceSettings>) => setSettings((current) => ({ ...current, ...changes }));
  const resetSettings = () => setSettings(DEFAULT_SETTINGS);
  const openSettings = (event: MouseEvent<HTMLButtonElement>) => { activeSettingsTrigger.current = event.currentTarget; setSettingsOpen(true); };
  const closeSettings = () => { setSettingsOpen(false); window.requestAnimationFrame(() => (activeSettingsTrigger.current ?? settingsButton.current)?.focus()); };

  const handleApproachKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    let next = activeApproach;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (activeApproach + 1) % approach.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (activeApproach - 1 + approach.length) % approach.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = approach.length - 1;
    else return;
    event.preventDefault();
    setActiveApproach(next);
    document.getElementById(`approach-tab-${next}`)?.focus();
  };

  const copyContact = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(value);
      window.setTimeout(() => setCopiedValue((current) => current === value ? null : current), 1700);
    } catch {
      setCopiedValue(null);
    }
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className={`site-shell ${ready ? 'is-ready' : 'is-loading'} ${settings.motion ? '' : 'motion-off'}`} style={cssVars} aria-busy={!ready}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="ambient ambient-three" aria-hidden="true" />
      <div className="background-grid" aria-hidden="true" />

      <header className={`site-header glass-surface ${settings.themeStyle === 'hyperrealism' && headerScrolled ? 'is-scrolled' : ''}`} aria-hidden={!ready}>
        <a className="brand-lockup" href="#home" aria-label={`${company.name}, ${company.tagline}`} onClick={closeMobileMenu}>
          <ImageWithSkeleton src={company.logoMark} alt="" className="brand-mark" critical />
          <span className="brand-wordmark">
            <span className="brand-name">{company.name}</span>
            <span className="brand-tagline">{company.tagline}</span>
          </span>
        </a>
        <nav id="primary-navigation" className={`primary-nav ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          {headerNavItems.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={activeSection === item.id ? 'is-active' : ''} aria-current={activeSection === item.id ? 'location' : undefined} onClick={closeMobileMenu}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <Magnetic enabled={settings.motion && settings.themeStyle !== 'bento-grid'} strength={6}>
            <button className="appearance-trigger" ref={settingsButton} type="button" onClick={openSettings} aria-haspopup="dialog" aria-expanded={settingsOpen} aria-controls="appearance-panel" aria-label={`Appearance settings, current theme ${settings.theme === 'light' ? 'light' : 'deep violet dark'}`}>
              <span className="trigger-icon" aria-hidden="true">{settings.theme === 'light' ? '◌' : '◐'}</span><span>Appearance</span>
            </button>
          </Magnetic>
          <Magnetic enabled={settings.motion && settings.themeStyle !== 'bento-grid'} strength={7}>
            <a className="header-contact" href="#contact">Get in touch <span aria-hidden="true">↗</span></a>
          </Magnetic>
          <button className="mobile-menu-toggle" ref={mobileMenuButton} type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} aria-controls="primary-navigation" onClick={() => setMobileMenuOpen((open) => !open)}>
            <span /><span />
          </button>
        </div>
      </header>

      <main id="main-content" aria-hidden={!ready}>
        {settings.themeStyle === 'bento-grid' ? (
          <BentoDashboard
            activeApproach={activeApproach}
            setActiveApproach={setActiveApproach}
            handleApproachKeys={handleApproachKeys}
            copiedValue={copiedValue}
            onCopy={copyContact}
          />
        ) : settings.themeStyle === '3d-interface' ? (
          <ThreeDInterface
            activeApproach={activeApproach}
            setActiveApproach={setActiveApproach}
            handleApproachKeys={handleApproachKeys}
            motionEnabled={settings.motion}
            copiedValue={copiedValue}
            onCopy={copyContact}
            onAppearance={openSettings}
          />
        ) : (
          <>
        <section id="home" className="hero-section page-container" aria-labelledby="hero-title" aria-hidden={!ready}>
          <LiquidWaterLayer />
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-mark" /> COMPANY OVERVIEW</p>
            <h1 id="hero-title">We are<br /><span>SynoraAI Labs.</span></h1>
            <p className="hero-description">{company.description}</p>
            <div className="hero-actions">
              <Magnetic enabled={settings.motion} strength={9}>
                <a className="button button-primary" href="#approach">Explore our approach <span aria-hidden="true">↗</span></a>
              </Magnetic>
              <Magnetic enabled={settings.motion} strength={5}>
                <a className="text-link" href="#projects">Discover our projects <span aria-hidden="true">→</span></a>
              </Magnetic>
            </div>
            <div className="hero-footnote"><span className="footnote-line" />{company.founding}</div>
          </div>

          <div className="hero-visual" aria-label="SynoraAI Labs brand identity">
            <div className="hero-orbit orbit-large" aria-hidden="true" />
            <div className="hero-orbit orbit-small" aria-hidden="true" />
            <div className="hero-identity-float">
              <div className="hero-glass-card glass-surface">
                <span className="card-kicker">COMPANY IDENTITY / 01</span>
                <div className="hero-logo-plaque">
                  <ImageWithSkeleton src={company.logo} alt="SynoraAI Labs logo with transparent background" className="hero-logo" critical />
                </div>
              </div>
              <div className="floating-chip chip-ai glass-surface"><span className="chip-dot" />AI</div>
              <div className="floating-chip chip-iot glass-surface"><span className="chip-dot" />IoT</div>
              <div className="floating-chip chip-emerging glass-surface">EMERGING TECHNOLOGY</div>
            </div>
            <div className="hero-coordinate" aria-hidden="true">S / 01<br />28° 36' 00" N</div>
          </div>
          <div className="hero-bottom-note"><span>01 / 06</span><span>SCROLL TO EXPLORE</span><span className="scroll-line" /></div>
        </section>

        {settings.themeStyle === 'hyperrealism' && <section id="approach" className="section approach-section" aria-labelledby="approach-title">
          <div className="page-container">
            <Suspense fallback={<div className="hyper-liquid-fallback">{approach.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.description}</p></article>)}</div>}><HyperrealismLiquidApproach motion={settings.motion} /></Suspense>
          </div>
        </section>}

        <section id="about" className="section page-container about-section" aria-labelledby="about-title">
          <SectionHeading index={settings.themeStyle === 'hyperrealism' ? '03' : '01'} eyebrow="THE COMPANY" title="A meeting point for ideas and application." id="about-title" />
          <div className="about-grid">
            <div className="about-lead glass-surface">
              <span className="large-quote" aria-hidden="true">“</span>
              <h3>{company.intro}</h3>
              <p>{company.description}</p>
            </div>
            <div className="about-side">
              <div className="about-note glass-surface">
                <span className="mini-label">OUR FOUNDING</span>
                <p>{company.founding}</p>
                <span className="note-index">01</span>
              </div>
              <div className="about-note about-note-accent glass-surface">
                <span className="mini-label">OUR INTERSECTION</span>
                <p>{company.intersection}</p>
                <span className="note-index">02</span>
              </div>
            </div>
          </div>
        </section>

        {settings.themeStyle !== 'hyperrealism' && <section id="approach" className="section approach-section" aria-labelledby="approach-title">
          <div className="page-container">
            <><SectionHeading index="02" eyebrow="HOW WE THINK" title="Our Approach" id="approach-title" description="Explore. Challenge. Build. Impact." /><div className="approach-layout">
              <div className="approach-tabs" role="tablist" aria-label="Our approach stages" onKeyDown={handleApproachKeys}>
                {approach.map((item, index) => (
                  <button
                    key={item.id}
                    id={`approach-tab-${index}`}
                    className={`approach-tab glass-surface ${activeApproach === index ? 'is-selected' : ''}`}
                    type="button"
                    role="tab"
                    aria-selected={activeApproach === index}
                    aria-controls="approach-panel"
                    tabIndex={activeApproach === index ? 0 : -1}
                    onClick={() => setActiveApproach(index)}
                  >
                    <span className="approach-number">{item.number}</span>
                    <span className="approach-tab-title">{item.title}</span>
                    <span className="approach-tab-arrow" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
              <div id="approach-panel" className="approach-detail glass-surface" role="tabpanel" aria-labelledby={`approach-tab-${activeApproach}`} tabIndex={0}>
                <span className="detail-index">{approach[activeApproach].number} / 04</span>
                <LazyApproachDroplet
                  tint={approachTintForTheme(settings.themeStyle, activeApproach)}
                  themeStyle={settings.themeStyle}
                  motionEnabled={settings.motion}
                  title={approach[activeApproach].title}
                />
                <p className="mini-label">{`OUR APPROACH / ${approach[activeApproach].number}`}</p>
                <h3>{approach[activeApproach].title}<span>.</span></h3>
                <p className="approach-description">{approach[activeApproach].description}</p>
                <div className="detail-footer"><span>SELECT A STAGE TO EXPLORE</span><span>{String(activeApproach + 1).padStart(2, '0')} — 04</span></div>
              </div>
            </div></>
          </div>
        </section>}

        <ProjectsSection motion={settings.motion} sectionIndex={settings.themeStyle === 'hyperrealism' ? '04' : '03'} />

        <section id="people" className="section people-section" aria-labelledby="people-title">
          {settings.themeStyle === 'hyperrealism' ? (
            <div className="page-container hyperrealism-mirror-halls">
              <p className="hyperrealism-section-index"><span>05</span><i aria-hidden="true" />THE PEOPLE</p>
              <MirrorHall title="Our Leaders" motion={settings.motion} items={leaders.map((person) => ({ name: person.name, detail: person.role, photo: person.image }))} />
              <MirrorHall title="Tech Firepower" motion={settings.motion} items={team.map((person) => ({ name: person.name, detail: person.role, photo: person.image }))} />
            </div>
          ) : <div className="page-container">
            <SectionHeading index="04" eyebrow="THE PEOPLE" title="Our Leaders" id="people-title" description="Original leadership profiles and credentials." />
            <div className="leaders-grid">
              {leaders.map((person, index) => <PersonCard key={person.id} person={person} index={index} />)}
            </div>
            <div className="team-heading-row">
              <div>
                <p className="eyebrow"><span className="eyebrow-mark" /> THE TEAM</p>
                <h3>Tech Firepower</h3>
              </div>
              <p>Five original team profiles and their supplied designations.</p>
            </div>
            <div className="team-grid">
              {team.map((person, index) => <TeamCard key={person.id} person={person} index={index} />)}
            </div>
          </div>}
        </section>

        <section id="contact" className="section page-container contact-section" aria-labelledby="contact-title">
          <div className="contact-panel glass-surface">
            <div className="contact-copy">
              <SectionHeading index={settings.themeStyle === 'hyperrealism' ? '06' : '05'} eyebrow="START A CONVERSATION" title="Contact us" id="contact-title" description="Tell us what you're working on." />
              <div className="contact-decoration" aria-hidden="true"><span /><span /><span /></div>
            </div>
            <div className="contact-details">
              <div className="contact-group">
                <span className="mini-label">EMAIL</span>
                {contact.emails.map((email) => <ContactRow key={email} value={email} href={`mailto:${email}`} copied={copiedValue === email} onCopy={copyContact} hyperrealism={settings.themeStyle === 'hyperrealism'} />)}
              </div>
              <div className="contact-group">
                <span className="mini-label">PHONE</span>
                {contact.phones.map((phone) => <ContactRow key={phone} value={phone} href={`tel:${phone}`} copied={copiedValue === phone} onCopy={copyContact} hyperrealism={settings.themeStyle === 'hyperrealism'} />)}
              </div>
            </div>
          </div>
        </section>
          </>
        )}
      </main>

      {settings.themeStyle !== 'bento-grid' && <footer className="site-footer page-container" aria-hidden={!ready}>
        <div className="footer-brand">
          <span className="footer-wordmark">{company.name}</span>
        </div>
        <p>© {new Date().getFullYear()} {company.name}</p>
        <a href="#home">Back to top ↑</a>
      </footer>}

      {settings.themeStyle === 'hyperrealism' && <nav className={`hyperrealism-dock ${hyperDockVisible ? 'is-visible' : 'is-hidden'}`} aria-label="Main navigation" onFocus={() => { hyperDockFocused.current = true; setHyperDockVisible(true); }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { hyperDockFocused.current = false; setHyperDockVisible(window.scrollY >= 80 && hyperDockScrollingUp.current); } }}>
        {HYPERREALISM_DOCK_ITEMS.map((item) => <a key={item.id} href={`#${item.id}`} className={`${activeSection === item.id ? 'is-active' : ''} ${dockAnimation === item.id ? `is-playing play-${item.id}` : ''}`} aria-current={activeSection === item.id ? 'location' : undefined} onClick={() => {
          if (!settings.motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          setDockAnimation(item.id);
          setDockReplay((value) => value + 1);
          window.setTimeout(() => setDockAnimation((current) => current === item.id ? '' : current), 720);
        }}>
          <span className="hyper-dock-icon-wrap" key={`${item.id}-${dockReplay}`} aria-hidden="true"><DockIcon name={item.id} /><i className="hyper-dock-ripple" /><i className="hyper-dock-sparks" /></span>{item.label}
        </a>)}
      </nav>}

      {settingsOpen && (
        <>
          <button className="drawer-backdrop" type="button" aria-label="Close appearance controls" onClick={closeSettings} />
          <aside id="appearance-panel" ref={settingsPanelRef} className="appearance-panel glass-surface" role="dialog" aria-modal="true" aria-labelledby="appearance-title">
            <div className="appearance-panel-header">
              <div><span className="mini-label">PERSONALISE THE INTERFACE</span><h2 id="appearance-title">Appearance</h2></div>
              <button ref={closeSettingsButton} className="icon-button" type="button" onClick={closeSettings} aria-label="Close appearance controls">×</button>
            </div>
            <label className="setting-control theme-style-control">
              <span>Theme style</span>
              <select value={settings.themeStyle} onChange={(event) => updateSettings({ themeStyle: event.target.value as ThemeStyle })}>
                <option value="liquid-glass">Liquid glass</option>
                <option value="professional-light">Professional light</option>
                <option value="midnight-dark">Midnight dark</option>
                <option value="aurora">Aurora</option>
                <option value="sunset">Sunset</option>
                <option value="neumorphism">Neumorphism</option>
                <option value="brutalism">Brutalism</option>
                <option value="bento-grid">Bento grid</option>
                <option value="hyperrealism">Hyperrealism</option>
                <option value="3d-interface">3D interface</option>
              </select>
            </label>
            <p className="theme-style-summary">{themeStyleDescription(settings.themeStyle)}</p>
            <div className="theme-mode-section">
              <span className="theme-mode-label">COLOUR MODE</span>
              <div className="theme-mode-options" role="group" aria-label="Choose colour mode">
                <button className={`theme-mode-option ${settings.theme === 'light' ? 'is-selected' : ''}`} type="button" disabled={settings.themeStyle !== 'liquid-glass'} aria-pressed={settings.theme === 'light'} onClick={() => updateSettings({ theme: 'light' })}>
                  <span aria-hidden="true">☼</span> Light
                </button>
                <button className={`theme-mode-option ${settings.theme === 'dark' ? 'is-selected' : ''}`} type="button" disabled={settings.themeStyle !== 'liquid-glass'} aria-pressed={settings.theme === 'dark'} onClick={() => updateSettings({ theme: 'dark' })}>
                  <span aria-hidden="true">◐</span> Deep violet
                </button>
              </div>
            </div>
            <label className="setting-control">
              <span>Accent palette</span>
              <select disabled={settings.themeStyle !== 'liquid-glass'} value={settings.accent} onChange={(event) => updateSettings({ accent: event.target.value as AccentTheme })}>
                <option value="violet">Lavender violet</option>
                <option value="blue">Ice blue</option>
              </select>
            </label>
            {settings.themeStyle !== 'liquid-glass' && <p className="theme-control-note">Colour mode and accent palette apply to Liquid glass only.</p>}
            <label className="setting-control">
              <span><span>Glass blur</span><output>{settings.glassBlur}px</output></span>
              <input type="range" min="8" max="32" step="1" disabled={!glassControlsEnabled} value={settings.glassBlur} onChange={(event) => updateSettings({ glassBlur: Number(event.target.value) })} />
            </label>
            <label className="setting-control">
              <span><span>Surface opacity</span><output>{Math.round(settings.glassOpacity * 100)}%</output></span>
              <input type="range" min="0.38" max="0.86" step="0.01" disabled={!glassControlsEnabled} value={settings.glassOpacity} onChange={(event) => updateSettings({ glassOpacity: Number(event.target.value) })} />
            </label>
            {!glassControlsEnabled && <p className="theme-control-note">Glass blur and surface opacity do not apply to this theme.</p>}
            <div className="setting-switch-row">
              <div><strong>Ambient motion</strong><span>Subtle movement and reveal effects</span></div>
              <button className={`switch ${settings.motion ? 'is-on' : ''}`} type="button" role="switch" aria-checked={settings.motion} onClick={() => updateSettings({ motion: !settings.motion })}><span /></button>
            </div>
            <button className="reset-settings" type="button" onClick={resetSettings}>Reset appearance settings ↺</button>
            <p className="settings-footnote">These controls customise this browser view only. Content is maintained in <code>src/content/company.ts</code>.</p>
          </aside>
        </>
      )}

      {!ready && <SkeletonScreen />}
    </div>
  );
}

function LazyApproachDroplet({ tint, themeStyle, motionEnabled, title }: { tint: string; themeStyle: ThemeStyle; motionEnabled: boolean; title: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !('IntersectionObserver' in window)) { setShouldLoad(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShouldLoad(true);
      observer.disconnect();
    }, { rootMargin: '180px' });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const fallback = <div className="approach-droplet-static" style={{ '--droplet-tint': tint } as CSSProperties} aria-hidden="true" />;

  return (
    <div ref={stageRef} className="approach-droplet-stage" role="img" aria-label={`Floating translucent water droplet, ${title} light`}>
      {shouldLoad ? <Suspense fallback={fallback}><ApproachDroplet tint={tint} themeStyle={themeStyle} motionEnabled={motionEnabled} /></Suspense> : fallback}
    </div>
  );
}

function ThreeDInterface({
  activeApproach,
  setActiveApproach,
  handleApproachKeys,
  motionEnabled,
  copiedValue,
  onCopy,
  onAppearance,
}: {
  activeApproach: number;
  setActiveApproach: (index: number) => void;
  handleApproachKeys: (event: KeyboardEvent<HTMLDivElement>) => void;
  motionEnabled: boolean;
  copiedValue: string | null;
  onCopy: (value: string) => void;
  onAppearance: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const [activeProject, setActiveProject] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [dockVisible, setDockVisible] = useState(true);
  const platformRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const currentProject = projects[activeProject];
  const changeProject = (direction: number) => setActiveProject((index) => (index + direction + projects.length) % projects.length);

  useEffect(() => {
    let previousY = window.scrollY;
    const updateDock = () => {
      const currentY = window.scrollY;
      if (currentY < 80 || currentY < previousY - 3) setDockVisible(true);
      else if (currentY > previousY + 3) setDockVisible(false);
      previousY = currentY;
    };
    window.addEventListener('scroll', updateDock, { passive: true });
    return () => window.removeEventListener('scroll', updateDock);
  }, []);

  const onPlatformPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!motionEnabled || event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty('--platform-rotate-x', `${(-y * 7).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--platform-rotate-y', `${(x * 9).toFixed(2)}deg`);
  };
  const resetPlatform = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--platform-rotate-x', '0deg');
    event.currentTarget.style.setProperty('--platform-rotate-y', '0deg');
  };
  const onCarouselKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); changeProject(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); changeProject(1); }
  };

  return (
    <div className={`three-d-experience ${motionEnabled ? '' : 'three-d-motion-off'}`}>
      <div className="three-d-topline">
        <a href="#home" className="three-d-brand" aria-label={`${company.name}, ${company.tagline}`}>
          <ImageWithSkeleton src={company.logoMark} alt="" className="three-d-brand-mark" />
          <span>{company.name}<small>{company.tagline}</small></span>
        </a>
        <button className="three-d-appearance" type="button" onClick={onAppearance} aria-haspopup="dialog" aria-controls="appearance-panel">Appearance</button>
      </div>

      <div className="three-d-world">
        <section id="home" className="three-d-hero" aria-labelledby="three-d-title">
          <div className="three-d-hero-copy">
            <p className="three-d-kicker">COMPANY SYSTEM / 01</p>
            <h1 id="three-d-title">{company.intro}</h1>
            <p>{company.description}</p>
            <p className="three-d-founding">{company.founding}</p>
            <p className="three-d-intersection">{company.intersection}</p>
          </div>
          <div className="three-d-platform-wrap" ref={platformRef} onPointerMove={onPlatformPointerMove} onPointerLeave={resetPlatform}>
            <Suspense fallback={null}><HeroLiquidMetaballs motionEnabled={motionEnabled} /></Suspense>
            <div className="three-d-platform" aria-label="SynoraAI Labs logo on a layered 3D platform">
              <div className="three-d-platform-shadow" />
              <div className="three-d-platform-base" />
              <div className="three-d-platform-layer" />
              <div className="three-d-logo-face"><ImageWithSkeleton src={company.logo} alt="Original SynoraAI Labs logo" className="three-d-logo" critical /></div>
              <span className="three-d-platform-label">{company.tagline}</span>
            </div>
          </div>
        </section>

        <section id="projects" className="three-d-section three-d-projects" aria-labelledby="three-d-projects-title">
          <div className="three-d-section-heading"><div><p className="three-d-kicker">MISSIONS / 02</p><h2 id="three-d-projects-title">Our Projects</h2></div><p>Four areas where we build.</p></div>
          <div className="three-d-carousel" ref={carouselRef} tabIndex={0} onKeyDown={onCarouselKeyDown} onTouchStart={(event) => setTouchStart(event.touches[0]?.clientX ?? null)} onTouchEnd={(event) => { if (touchStart === null) return; const delta = event.changedTouches[0]?.clientX - touchStart; if (Math.abs(delta) > 36) changeProject(delta < 0 ? 1 : -1); setTouchStart(null); }} aria-label="Projects carousel. Use left and right arrow keys to change project.">
            <button className="three-d-carousel-arrow three-d-carousel-prev" type="button" aria-label="Previous project" onClick={() => changeProject(-1)} aria-controls="three-d-project-detail-title">&#8592;</button>
            <div className="three-d-carousel-stage">
              {projects.map((project, index) => {
                const offset = (index - activeProject + projects.length) % projects.length;
                const signedOffset = offset > projects.length / 2 ? offset - projects.length : offset;
                return <button key={project.id} type="button" className={`three-d-project-card ${index === activeProject ? 'is-current' : ''}`} style={{ '--card-x': `${signedOffset * 220}px`, '--card-z': `${index === activeProject ? 90 : -35 - Math.abs(signedOffset) * 70}px`, '--card-rotate': `${signedOffset * -20}deg`, '--card-scale': index === activeProject ? '1' : String(0.88 - Math.abs(signedOffset) * 0.045), '--card-opacity': index === activeProject ? '1' : '0.72', zIndex: 5 - Math.abs(signedOffset) } as CSSProperties} aria-pressed={index === activeProject} onClick={() => setActiveProject(index)}>
                  <span className="three-d-project-index">{project.number} / 04</span>
                  <ProjectVisual kind={project.visual} />
                  <strong>{project.title}</strong>
                  {index === activeProject && <span className="three-d-project-hint">Select to view mission details</span>}
                </button>;
              })}
            </div>
            <button className="three-d-carousel-arrow three-d-carousel-next" type="button" aria-label="Next project" onClick={() => changeProject(1)} aria-controls="three-d-project-detail-title">&#8594;</button>
          </div>
          <article className="three-d-project-detail" aria-live="polite" aria-labelledby="three-d-project-detail-title">
            <div><p className="three-d-kicker">MISSION / {currentProject.number}</p><h3 id="three-d-project-detail-title">{currentProject.title}</h3></div>
            <p>{currentProject.description}</p>
          </article>
        </section>

        <section id="approach" className="three-d-section three-d-approach" aria-labelledby="three-d-approach-title">
          <div className="three-d-section-heading"><div><p className="three-d-kicker">LEVEL TRACK / 03</p><h2 id="three-d-approach-title">Our Approach</h2></div><p>Explore. Challenge. Build. Impact.</p></div>
          <div className="three-d-level-tabs" style={{ '--stage-progress': String(activeApproach / (approach.length - 1)) } as CSSProperties} role="tablist" aria-label="Approach level track" onKeyDown={handleApproachKeys}>
            {approach.map((item, index) => <button key={item.id} id={`approach-tab-${index}`} type="button" role="tab" aria-selected={activeApproach === index} aria-controls="three-d-approach-panel" tabIndex={activeApproach === index ? 0 : -1} className={`three-d-level ${activeApproach === index ? 'is-active' : ''}`} onClick={() => setActiveApproach(index)}><span>{item.number}</span><strong>{item.title}</strong></button>)}
          </div>
          <div className="three-d-approach-panel" id="three-d-approach-panel" role="tabpanel" aria-labelledby={`approach-tab-${activeApproach}`}>
            <div><p className="three-d-kicker">STAGE / {approach[activeApproach].number}</p><h3>{approach[activeApproach].title}</h3><p>{approach[activeApproach].description}</p></div>
            <LazyApproachDroplet tint={APPROACH_TINTS[activeApproach]} themeStyle="3d-interface" motionEnabled={motionEnabled} title={approach[activeApproach].title} />
          </div>
        </section>

        <section id="people" className="three-d-section three-d-people" aria-labelledby="three-d-people-title">
          <div className="three-d-section-heading"><div><p className="three-d-kicker">PLAYERS / 04</p><h2 id="three-d-people-title">Our Leaders &amp; Team</h2></div></div>
          <div className="three-d-people-grid">{[...leaders, ...team].map((person) => <article className="three-d-person" key={person.id}><ImageWithSkeleton src={person.image} alt={`${person.name} original portrait`} className="three-d-person-image" /><span><strong>{person.name}</strong><small>{person.role}</small></span></article>)}</div>
        </section>

        <section id="contact" className="three-d-section three-d-contact" aria-labelledby="three-d-contact-title">
          <div className="three-d-section-heading"><div><p className="three-d-kicker">CONNECT / 05</p><h2 id="three-d-contact-title">Contact us</h2></div></div>
          <div className="three-d-contact-columns"><div><h3>Email</h3>{contact.emails.map((value) => <ContactRow key={value} value={value} href={`mailto:${value}`} copied={copiedValue === value} onCopy={onCopy} />)}</div><div><h3>Phone</h3>{contact.phones.map((value) => <ContactRow key={value} value={value} href={`tel:${value}`} copied={copiedValue === value} onCopy={onCopy} />)}</div></div>
        </section>
      </div>

      <nav className={`three-d-dock ${dockVisible ? 'is-visible' : 'is-hidden'}`} aria-label="Main navigation" onFocus={() => setDockVisible(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDockVisible(false); }}>
        {[{ id: 'home', label: 'Home', icon: '⌂' }, { id: 'projects', label: 'Projects', icon: '▦' }, { id: 'approach', label: 'Approach', icon: '◇' }, { id: 'people', label: 'People', icon: '◉' }, { id: 'contact', label: 'Contact', icon: '↗' }].map((item) => <a key={item.id} href={`#${item.id}`}><span aria-hidden="true">{item.icon}</span>{item.label}</a>)}
      </nav>
    </div>
  );
}

function BentoDashboard({
  activeApproach,
  setActiveApproach,
  handleApproachKeys,
  copiedValue,
  onCopy,
}: {
  activeApproach: number;
  setActiveApproach: (index: number) => void;
  handleApproachKeys: (event: KeyboardEvent<HTMLDivElement>) => void;
  copiedValue: string | null;
  onCopy: (value: string) => void;
}) {
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeProject && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [activeProject]);

  useEffect(() => {
    if (!activeProject) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previousOverflow; };
  }, [activeProject]);

  const closeProject = () => dialogRef.current?.close();
  const openProject = (project: ProjectItem, event: MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = event.currentTarget;
    setActiveProject(project);
  };

  return (
    <div className="bento-dashboard">
      <div className="bento-dashboard-grid">
        <section id="home" className="bento-tile bento-intro" aria-labelledby="bento-company-title">
          <div className="bento-intro-copy">
            <p className="bento-kicker">COMPANY OVERVIEW / 01</p>
            <h1 id="bento-company-title">{company.intro}</h1>
            <p className="bento-company-description">{company.description}</p>
            <p className="bento-company-founding">{company.founding}</p>
          </div>
          <ImageWithSkeleton src={company.logo} alt="Original SynoraAI Labs logo" className="bento-company-logo" critical />
          <p className="bento-company-tagline">{company.tagline}</p>
          <p className="bento-company-intersection">{company.intersection}</p>
        </section>

        <section id="approach" className="bento-tile bento-approach" aria-labelledby="bento-approach-title">
          <div className="bento-tile-heading">
            <p className="bento-kicker">HOW WE THINK / 02</p>
            <h2 id="bento-approach-title">Our Approach</h2>
          </div>
          <div className="bento-approach-tabs" role="tablist" aria-label="Our approach stages" onKeyDown={handleApproachKeys}>
            {approach.map((item, index) => (
              <button key={item.id} id={`approach-tab-${index}`} className={`bento-approach-tab ${activeApproach === index ? 'is-selected' : ''}`} type="button" role="tab" aria-selected={activeApproach === index} aria-controls="bento-approach-panel" tabIndex={activeApproach === index ? 0 : -1} onClick={() => setActiveApproach(index)}>
                <span>{item.number}</span>{item.title}
              </button>
            ))}
          </div>
          <div id="bento-approach-panel" className="bento-approach-panel" role="tabpanel" aria-labelledby={`approach-tab-${activeApproach}`} tabIndex={0}>
            <p className="bento-kicker">STAGE / {approach[activeApproach].number}</p>
            <h3>{approach[activeApproach].title}</h3>
            <p>{approach[activeApproach].description}</p>
          </div>
        </section>

        {projects.map((project, index) => (
          <button key={project.id} id={index === 0 ? 'projects' : undefined} ref={(element) => { if (activeProject?.id === project.id && element) triggerRef.current = element; }} type="button" className={`bento-tile bento-project-tile bento-project-${project.visual}`} aria-haspopup="dialog" aria-controls="bento-project-detail-dialog" onClick={(event) => openProject(project, event)}>
            <span className="bento-project-index">{project.number} / 04</span>
            <ProjectVisual kind={project.visual} />
            <span className="bento-project-title">{project.title}</span>
            <span className="bento-project-description">{project.description}</span>
            <span className="bento-project-open" aria-hidden="true">?</span>
          </button>
        ))}

        <section id="people" className="bento-tile bento-people" aria-labelledby="bento-people-title">
          <div className="bento-tile-heading"><p className="bento-kicker">THE PEOPLE / 07</p><h2 id="bento-people-title">Our Leaders &amp; Team</h2></div>
          <div className="bento-people-list">
            {[...leaders, ...team].map((person) => (
              <article className="bento-person" key={person.id}>
                <ImageWithSkeleton src={person.image} alt={`${person.name} original portrait`} className="bento-person-image" />
                <span><strong>{person.name}</strong><small>{person.role}</small></span>
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="bento-tile bento-contact" aria-labelledby="bento-contact-title">
          <div className="bento-tile-heading"><p className="bento-kicker">START A CONVERSATION / 08</p><h2 id="bento-contact-title">Contact us</h2></div>
          <div className="bento-contact-group"><h3>Email</h3>{contact.emails.map((value) => <ContactRow key={value} value={value} href={`mailto:${value}`} copied={copiedValue === value} onCopy={onCopy} />)}</div>
          <div className="bento-contact-group"><h3>Phone</h3>{contact.phones.map((value) => <ContactRow key={value} value={value} href={`tel:${value}`} copied={copiedValue === value} onCopy={onCopy} />)}</div>
        </section>
      </div>

      <dialog ref={dialogRef} id="bento-project-detail-dialog" className="bento-project-dialog" aria-labelledby="bento-project-dialog-title" onClose={() => { setActiveProject(null); window.requestAnimationFrame(() => triggerRef.current?.focus()); }} onClick={(event) => { if (event.target === dialogRef.current) closeProject(); }}>
        {activeProject && <div className="bento-dialog-content"><p className="bento-kicker">PROJECT / {activeProject.number}</p><h2 id="bento-project-dialog-title">{activeProject.title}</h2><p>{activeProject.description}</p><button className="bento-dialog-close" type="button" onClick={closeProject}>Close</button></div>}
      </dialog>
    </div>
  );
}

function ProjectsSection({ motion, sectionIndex }: { motion: boolean; sectionIndex: string }) {
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (activeProject && dialog && !dialog.open) dialog.showModal();
  }, [activeProject]);

  useEffect(() => {
    if (!activeProject) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previousOverflow; };
  }, [activeProject]);

  const openProject = (project: ProjectItem, event: MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = event.currentTarget;
    setActiveProject(project);
  };

  const closeProject = () => dialogRef.current?.close();
  const handleDialogClose = () => {
    setActiveProject(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <section id="projects" className="section page-container projects-section" aria-labelledby="projects-title">
      <SectionHeading index={sectionIndex} eyebrow="WHERE WE WORK" title="Our Projects" id="projects-title" description="Four areas where we build." />
      <div className="projects-grid">
        {projects.map((project) => (
          <button
            key={project.id}
            ref={(element) => { if (activeProject?.id === project.id && element) triggerRef.current = element; }}
            type="button"
            className={`project-card-button glass-surface project-${project.visual}`}
            aria-haspopup="dialog"
            aria-controls="project-detail-dialog"
            onClick={(event) => openProject(project, event)}
            onPointerMove={(event) => {
              if (!motion || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              const x = (event.clientX - bounds.left) / bounds.width - 0.5;
              const y = (event.clientY - bounds.top) / bounds.height - 0.5;
              event.currentTarget.style.setProperty('--project-tilt-x', `${-y * 3}deg`);
              event.currentTarget.style.setProperty('--project-tilt-y', `${x * 3}deg`);
            }}
            onPointerLeave={(event) => {
              event.currentTarget.style.removeProperty('--project-tilt-x');
              event.currentTarget.style.removeProperty('--project-tilt-y');
            }}
          >
            <span className="project-index">{project.number} / 04</span>
            <ProjectVisual kind={project.visual} />
            <span className="project-title">{project.title}</span>
            <span className="project-card-description">{project.description}</span>
            <span className="project-open" aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
      <p className="interaction-note"><span className="interaction-dot" /> Select any project to reveal its original description.</p>
      <dialog
        ref={dialogRef}
        id="project-detail-dialog"
        className="project-dialog"
        aria-labelledby="project-dialog-title"
        aria-describedby="project-dialog-description"
        onClose={handleDialogClose}
        onClick={(event) => { if (event.target === dialogRef.current) closeProject(); }}
      >
        {activeProject && (
          <div className={`project-dialog-surface project-${activeProject.visual}`}>
            <p className="project-dialog-index">{activeProject.number} / 04 · {activeProject.title}</p>
            <h2 id="project-dialog-title">{activeProject.title}</h2>
            <p id="project-dialog-description">{activeProject.description}</p>
            <button type="button" className="project-dialog-close" onClick={closeProject} aria-label="Close project details">Close <span aria-hidden="true">×</span></button>
          </div>
        )}
      </dialog>
    </section>
  );
}

function ProjectVisual({ kind }: { kind: ProjectItem['visual'] }) {
  return (
    <svg className={`project-visual project-visual-${kind}`} viewBox="0 0 260 180" fill="none" aria-hidden="true">
      {kind === 'education' && <g className="project-visual-planes" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <path d="m30 56 85-37 112 39-87 39L30 56Z" fill="rgba(255,255,255,.18)" />
        <path d="m30 78 85-37 112 39-87 39L30 78Z" fill="rgba(255,255,255,.28)" />
        <path d="m30 100 85-37 112 39-87 39L30 100Z" fill="rgba(255,255,255,.46)" />
        <path d="m115 63 25 11v24" />
      </g>}
      {kind === 'logistics' && <g className="project-visual-routes" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M20 126c38 0 37-72 78-72s38 52 73 52 35-50 69-50" />
        <path d="M20 145c50 0 44-45 82-45s47 31 76 31 31-32 62-32" opacity=".52" />
        <path d="M19 107c27 0 32-31 59-31s32 16 48 16" opacity=".35" />
        <circle cx="20" cy="126" r="5" fill="currentColor" /><circle cx="98" cy="54" r="5" fill="currentColor" />
        <circle cx="171" cy="106" r="5" fill="currentColor" /><circle cx="240" cy="56" r="5" fill="currentColor" />
        <circle cx="20" cy="145" r="3" fill="currentColor" /><circle cx="178" cy="131" r="3" fill="currentColor" />
      </g>}
      {kind === 'healthcare' && <g className="project-visual-pulse" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="130" cy="90" r="62" opacity=".22" /><circle cx="130" cy="90" r="45" opacity=".38" />
        <circle cx="130" cy="90" r="28" opacity=".58" />
        <path d="M37 94h48l12-22 20 42 19-55 17 35h70" strokeWidth="2.5" />
        <circle cx="130" cy="90" r="4" fill="currentColor" stroke="none" />
      </g>}
      {kind === 'security' && <g className="project-visual-scan" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M130 18 216 67v48l-86 49-86-49V67l86-49Z" fill="rgba(255,255,255,.12)" />
        <path d="M130 39 196 77v29l-66 38-66-38V77l66-38Z" opacity=".58" />
        <path d="M130 57v70M96 77l68 39M164 77l-68 39" opacity=".35" />
        <path d="M130 18a86 86 0 0 1 74 42" strokeWidth="4" strokeLinecap="round" />
        <path d="M205 113a86 86 0 0 1-69 50" strokeWidth="4" strokeLinecap="round" opacity=".68" />
      </g>}
    </svg>
  );
}

function DockIcon({ name }: { name: string }) {
  const gradientId = `hyper-gold-${name}`;
  const common = { fill: `url(#${gradientId})`, stroke: '#fff0bf', strokeWidth: 1.1, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return <svg className={`hyper-dock-svg icon-${name}`} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <defs><linearGradient id={gradientId} x1="4" y1="3" x2="27" y2="30" gradientUnits="userSpaceOnUse"><stop stopColor="#fff0bd"/><stop offset=".38" stopColor="#e6bd66"/><stop offset="1" stopColor="#9a671c"/></linearGradient></defs>
    {name === 'home' && <><path className="dock-drawing" d="M4 14.5 16 5l12 9.5h-3v12h-7v-8h-4v8H7v-12H4Z" {...common}/><path className="dock-door" d="M14 19h4v7h-4z" fill="#fff0bd"/></>}
    {name === 'projects' && <g className="dock-drawing" {...common}>{[[5,5],[17,5],[5,17],[17,17]].map(([x,y],i)=><rect key={i} className={`dock-tile tile-${i}`} x={x} y={y} width="10" height="10" rx="1.5"/>)}</g>}
    {name === 'approach' && <g className="dock-needle"><circle cx="16" cy="16" r="11" {...common}/><path d="m18.5 12-1.9 8.5-3.1-3.1-3-2.9L18.5 12Z" fill="#fff0bd" stroke="#8c5b13" strokeWidth=".8"/></g>}
    {name === 'people' && <g {...common}><circle className="dock-person p-one" cx="16" cy="9" r="3.2"/><circle className="dock-person p-two" cx="7.5" cy="12" r="2.7"/><circle className="dock-person p-three" cx="24.5" cy="12" r="2.7"/><path className="dock-person p-one" d="M9.5 25c.4-5 2.2-8 6.5-8s6.1 3 6.5 8H9.5Z"/><path className="dock-person p-two" d="M2 25c.3-4.2 1.8-6.7 5.4-6.7 1.3 0 2.3.3 3.1.9-.8 1.6-1.2 3.5-1.3 5.8H2Z"/><path className="dock-person p-three" d="M22.8 25c-.1-2.3-.5-4.2-1.3-5.8.8-.6 1.8-.9 3.1-.9 3.6 0 5.1 2.5 5.4 6.7h-7.2Z"/></g>}
    {name === 'contact' && <path className="dock-plane" d="m3 14 25-9-8.5 23-4.2-9.2L3 14Zm12.3 4.8L28 5" {...common}/>}
  </svg>;
}

function SectionHeading({ index, eyebrow, title, id, description }: { index: string; eyebrow: string; title: string; id: string; description?: string }) {
  return (
    <div className="section-heading">
      <div className="section-heading-meta"><span>{index}</span><span className="heading-rule" /><span>{eyebrow}</span></div>
      <div className="section-heading-main"><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div>
    </div>
  );
}

function PersonCard({ person, index }: { person: (typeof leaders)[number]; index: number }) {
  return (
    <article className="person-card glass-surface">
      <div className="person-image-wrap">
        <ImageWithSkeleton src={person.image} alt={`${person.name} original portrait`} className="person-image" />
        <span className="person-index">0{index + 1}</span>
      </div>
      <div className="person-card-body"><h3>{person.name}</h3><p>{person.role}</p></div>
    </article>
  );
}

function TeamCard({ person, index }: { person: (typeof team)[number]; index: number }) {
  return (
    <article className="team-card glass-surface">
      <div className="team-image-wrap"><ImageWithSkeleton src={person.image} alt={`${person.name} original portrait`} className="team-image" /><span className="team-index">0{index + 1}</span></div>
      <div className="team-card-body"><h3>{person.name}</h3><p>{person.role}</p></div>
    </article>
  );
}

function ContactRow({ value, href, copied, onCopy, hyperrealism = false }: { value: string; href: string; copied: boolean; onCopy: (value: string) => void; hyperrealism?: boolean }) {
  return (
    <div className="contact-row">
      <a href={href}>{value}</a>
      <button type="button" onClick={() => onCopy(value)} aria-label={`Copy ${value} to clipboard`} title="Copy to clipboard">{copied ? (hyperrealism ? 'Copied' : 'COPIED') : (hyperrealism ? 'Copy' : 'COPY')}</button>
    </div>
  );
}

export default function App() {
  return <GlassSite />;
}
