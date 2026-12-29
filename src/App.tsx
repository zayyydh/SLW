import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { ImageWithSkeleton, SkeletonScreen } from './components/SkeletonScreen';
import { LiquidWaterLayer } from './components/LiquidWaterLayer';
import { Magnetic } from './components/Magnetic';
import { approach, company, contact, leaders, projects, team } from './content/company';

type AccentTheme = 'violet' | 'blue';
type AppearanceSettings = {
  theme: 'light' | 'dark';
  accent: AccentTheme;
  glassBlur: number;
  glassOpacity: number;
  motion: boolean;
};

const DEFAULT_SETTINGS: AppearanceSettings = {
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

function readSettings(): AppearanceSettings {
  try {
    const stored = window.localStorage.getItem('synora-glass-settings');
    const parsed = stored ? JSON.parse(stored) as Partial<AppearanceSettings> : {};
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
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
  const settingsButton = useRef<HTMLButtonElement>(null);
  const closeSettingsButton = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLElement>(null);
  const activeSettingsTrigger = useRef<HTMLButtonElement | null>(null);
  const mobileMenuButton = useRef<HTMLButtonElement>(null);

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
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.accent = settings.accent;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'dark' ? '#17122A' : '#EDF0F8');
    document.documentElement.style.setProperty('--glass-blur', `${settings.glassBlur}px`);
    document.documentElement.style.setProperty('--glass-alpha', settings.glassOpacity.toString());
    document.documentElement.classList.toggle('motion-disabled', !settings.motion);
    try { window.localStorage.setItem('synora-glass-settings', JSON.stringify(settings)); } catch { /* local settings are optional */ }
  }, [settings]);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter((item): item is HTMLElement => Boolean(item));
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-18% 0px -58% 0px', threshold: [0, 0.12, 0.3, 0.55] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [ready]);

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

      <header className="site-header glass-surface" aria-hidden={!ready}>
        <a className="brand-lockup" href="#home" aria-label={`${company.name}, ${company.tagline}`} onClick={closeMobileMenu}>
          <ImageWithSkeleton src={company.logo} alt="Original SynoraAI Labs logo — Synergies Amplified" className="brand-logo" critical />
        </a>
        <nav id="primary-navigation" className={`primary-nav ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={activeSection === item.id ? 'is-active' : ''} aria-current={activeSection === item.id ? 'location' : undefined} onClick={closeMobileMenu}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <Magnetic enabled={settings.motion} strength={6}>
            <button className="appearance-trigger" ref={settingsButton} type="button" onClick={openSettings} aria-haspopup="dialog" aria-expanded={settingsOpen} aria-controls="appearance-panel" aria-label={`Appearance settings, current theme ${settings.theme === 'light' ? 'light' : 'deep violet dark'}`}>
              <span className="trigger-icon" aria-hidden="true">{settings.theme === 'light' ? '◌' : '◐'}</span><span>Appearance</span>
            </button>
          </Magnetic>
          <Magnetic enabled={settings.motion} strength={7}>
            <a className="header-contact" href="#contact">Get in touch <span aria-hidden="true">↗</span></a>
          </Magnetic>
          <button className="mobile-menu-toggle" ref={mobileMenuButton} type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} aria-controls="primary-navigation" onClick={() => setMobileMenuOpen((open) => !open)}>
            <span /><span />
          </button>
        </div>
      </header>

      <main id="main-content" aria-hidden={!ready}>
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

        <section id="about" className="section page-container about-section" aria-labelledby="about-title">
          <SectionHeading index="01" eyebrow="THE COMPANY" title="A meeting point for ideas and application." id="about-title" />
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

        <section id="approach" className="section approach-section" aria-labelledby="approach-title">
          <div className="page-container">
            <SectionHeading index="02" eyebrow="HOW WE THINK" title="Our Approach" id="approach-title" description="Explore. Challenge. Build. Impact." />
            <div className="approach-layout">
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
                <div className="detail-orb" aria-hidden="true"><span /></div>
                <p className="mini-label">{`OUR APPROACH / ${approach[activeApproach].number}`}</p>
                <h3>{approach[activeApproach].title}<span>.</span></h3>
                <p className="approach-description">{approach[activeApproach].description}</p>
                <div className="detail-footer"><span>SELECT A STAGE TO EXPLORE</span><span>{String(activeApproach + 1).padStart(2, '0')} — 04</span></div>
              </div>
            </div>
          </div>
        </section>

        <section id="projects" className="section page-container projects-section" aria-labelledby="projects-title">
          <SectionHeading index="03" eyebrow="WHERE WE WORK" title="Our Projects" id="projects-title" description="Four areas from the original company portfolio." />
          <div className="projects-grid">
            {projects.map((project) => (
              <details className={`project-card glass-surface project-${project.visual}`} key={project.id}>
                <summary>
                  <span className="project-index">{project.number} / 04</span>
                  <span className="project-mark" aria-hidden="true"><span /><i /></span>
                  <span className="project-title">{project.title}</span>
                  <span className="project-open" aria-hidden="true">+</span>
                </summary>
                <div className="project-description"><p>{project.description}</p></div>
              </details>
            ))}
          </div>
          <p className="interaction-note"><span className="interaction-dot" /> Select any project to reveal its original description.</p>
        </section>

        <section id="people" className="section people-section" aria-labelledby="people-title">
          <div className="page-container">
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
          </div>
        </section>

        <section id="contact" className="section page-container contact-section" aria-labelledby="contact-title">
          <div className="contact-panel glass-surface">
            <div className="contact-copy">
              <SectionHeading index="05" eyebrow="START A CONVERSATION" title="Contact Us at.." id="contact-title" description="The original contact details supplied by SynoraAI Labs." />
              <div className="contact-decoration" aria-hidden="true"><span /><span /><span /></div>
            </div>
            <div className="contact-details">
              <div className="contact-group">
                <span className="mini-label">EMAIL</span>
                {contact.emails.map((email) => <ContactRow key={email} value={email} href={`mailto:${email}`} copied={copiedValue === email} onCopy={copyContact} />)}
              </div>
              <div className="contact-group">
                <span className="mini-label">PHONE</span>
                {contact.phones.map((phone) => <ContactRow key={phone} value={phone} href={`tel:${phone}`} copied={copiedValue === phone} onCopy={copyContact} />)}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer page-container" aria-hidden={!ready}>
        <div className="footer-brand">
          <span className="footer-wordmark">{company.name}</span>
        </div>
        <p>© {new Date().getFullYear()} {company.name}</p>
        <a href="#home">Back to top ↑</a>
      </footer>

      {settingsOpen && (
        <>
          <button className="drawer-backdrop" type="button" aria-label="Close appearance controls" onClick={closeSettings} />
          <aside id="appearance-panel" ref={settingsPanelRef} className="appearance-panel glass-surface" role="dialog" aria-modal="true" aria-labelledby="appearance-title">
            <div className="appearance-panel-header">
              <div><span className="mini-label">PERSONALISE THE INTERFACE</span><h2 id="appearance-title">Appearance</h2></div>
              <button ref={closeSettingsButton} className="icon-button" type="button" onClick={closeSettings} aria-label="Close appearance controls">×</button>
            </div>
            <div className="theme-mode-section">
              <span className="theme-mode-label">COLOUR MODE</span>
              <div className="theme-mode-options" role="group" aria-label="Choose colour mode">
                <button className={`theme-mode-option ${settings.theme === 'light' ? 'is-selected' : ''}`} type="button" aria-pressed={settings.theme === 'light'} onClick={() => updateSettings({ theme: 'light' })}>
                  <span aria-hidden="true">☼</span> Light
                </button>
                <button className={`theme-mode-option ${settings.theme === 'dark' ? 'is-selected' : ''}`} type="button" aria-pressed={settings.theme === 'dark'} onClick={() => updateSettings({ theme: 'dark' })}>
                  <span aria-hidden="true">◐</span> Deep violet
                </button>
              </div>
            </div>
            <label className="setting-control">
              <span>Accent palette</span>
              <select value={settings.accent} onChange={(event) => updateSettings({ accent: event.target.value as AccentTheme })}>
                <option value="violet">Lavender violet</option>
                <option value="blue">Ice blue</option>
              </select>
            </label>
            <label className="setting-control">
              <span><span>Glass blur</span><output>{settings.glassBlur}px</output></span>
              <input type="range" min="8" max="32" step="1" value={settings.glassBlur} onChange={(event) => updateSettings({ glassBlur: Number(event.target.value) })} />
            </label>
            <label className="setting-control">
              <span><span>Surface opacity</span><output>{Math.round(settings.glassOpacity * 100)}%</output></span>
              <input type="range" min="0.38" max="0.86" step="0.01" value={settings.glassOpacity} onChange={(event) => updateSettings({ glassOpacity: Number(event.target.value) })} />
            </label>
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

function ContactRow({ value, href, copied, onCopy }: { value: string; href: string; copied: boolean; onCopy: (value: string) => void }) {
  return (
    <div className="contact-row">
      <a href={href}>{value}</a>
      <button type="button" onClick={() => onCopy(value)} aria-label={`Copy ${value} to clipboard`} title="Copy to clipboard">{copied ? 'COPIED' : 'COPY'}</button>
    </div>
  );
}

export default function App() {
  return <GlassSite />;
}
