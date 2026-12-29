# SynoraAI Labs — Glassmorphism Website

A standalone, responsive, front-end-only company website for SynoraAI Labs, built with React, TypeScript and Vite.

This project is intentionally separate from the existing Neural Journey and Retro Residence experiments. It has its own folder, entry point, styles, assets and dependency set. It does not import or route to either earlier experience.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Production build:

```bash
npm run build
```

Type check:

```bash
npm run typecheck
```

## Where to edit the website

- `src/content/company.ts` — single source of truth for all company copy, approach stages, project descriptions, people, roles and contact details.
- `src/styles.css` — glassmorphism design system, responsive layout, glass tokens and visual styling.
- `src/App.tsx` — page sections, navigation, appearance controls and user interactions.
- `src/components/SkeletonScreen.tsx` — page-level loading skeleton and per-image loading skeletons.
- `src/components/LiquidWaterLayer.tsx` — lightweight animated SVG liquid ribbons and specular floating droplets.
- `src/components/Magnetic.tsx` — reusable, hover-local magnetic wrapper for selected buttons and links.
- `public/assets/brand/synora-original.webp` — original SynoraAI Labs logo, preserved unchanged.
- `public/assets/people/` — original profile crops extracted from the supplied company artwork; no generated or substituted people.

## Included interactions

- Responsive navigation with active-section indication and an accessible mobile menu.
- Keyboard-operable approach tabs.
- Expandable project descriptions.
- Email and telephone links with copy controls.
- Appearance panel with accent palette, glass blur, glass opacity and ambient-motion controls.
- Animated liquid-glass water ribbons and floating droplets in the hero; decorative effects never intercept pointer input.
- Local magnetic movement on selected buttons and calls to action. The effect activates only inside each control's hover zone, has a small proximity margin, and resets on pointer leave. It does not track or move the page cursor globally.
- Browser-local persistence for appearance preferences.
- Reduced-motion support.
- Page-level skeleton while critical fonts/logo load, plus independent image skeletons.

## Scope

UI only. No backend, database, authentication, CMS or server-side form handling. Update the supplied content in `src/content/company.ts`; preserve the source wording unless the company owner explicitly approves a change.


## Latest visual update

The hero uses one restrained liquid-glass ribbon behind the identity-card side, leaving the copy area clear. A transparent logo derivative is used by the site; the original yellow-background file remains in `public/assets/brand/synora-original.webp` as the untouched backup. The Appearance drawer provides Light and Deep violet theme selection.

Run `npm install` then `npm run dev`. Verify with `npm run build` before deployment.
