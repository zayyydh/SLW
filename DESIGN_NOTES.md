# SynoraAI Labs — Glassmorphism UI Design Notes

## Project separation

This is a standalone project folder. It does not import, mount, route to or share runtime state with the Neural Journey or Retro Residence experiments. Its dependencies are limited to React, React DOM, Vite, TypeScript and the React Vite plugin.

## Design direction

A responsive glassmorphism interface with pearl/lavender surfaces, a soft ambient gradient atmosphere, indigo typography and a configurable violet/blue/teal accent. Glass panels use translucent surfaces, adjustable blur, fine borders and restrained shadows. The interface prioritises readable contrast over excessive transparency.

## Responsive layout

- Desktop: wide editorial hero, four-column leadership cards, five-column team cards and two-column project cards.
- Tablet: reduced navigation gaps and two-column people layouts.
- Mobile: accessible compact navigation, stacked hero, stacked content, touch-friendly interactive controls and simplified appearance settings.
- Layout uses fluid typography, max-width containers and breakpoint-specific compositions.

## Accessibility and manual interaction

- Skip link, semantic landmarks, named sections and heading hierarchy.
- Navigation uses native anchor links and reports the active visible section.
- Mobile menu has explicit open/close control and Escape handling.
- Approach selector uses tab roles, selected state, arrow-key navigation, Home and End keys.
- Project details use native `details`/`summary` disclosures.
- Email and phone details use `mailto:` and `tel:` links; copy controls use the Clipboard API when available.
- Appearance controls expose labelled select, range and switch inputs.
- Appearance drawer includes Escape handling, focus management and a keyboard focus loop.
- Visible keyboard focus, adequate target sizing and reduced-motion support are included.

## Liquid-glass water treatment

- `LiquidWaterLayer.tsx` adds layered SVG liquid ribbons with pearl, lavender and ice-blue specular highlights, plus six restrained floating droplets.
- The water layer is decorative, positioned behind hero content and uses `pointer-events: none`, so it cannot block controls or interfere with selection.
- Water movement is slow and low-amplitude. It becomes static when the Appearance panel's motion setting is disabled or when the user requests reduced motion.
- On narrower screens the layer is less opaque to protect text contrast and reduce visual clutter.

## Local magnetic controls

- `Magnetic.tsx` provides a reusable wrapper for selected CTAs and appearance controls.
- Pointer coordinates are read only while the pointer is inside the wrapper's local hover area (including a small transparent activation margin). There is no global cursor tracker and the page cursor itself is never moved.
- The wrapped control shifts by a small, bounded amount toward the pointer and smoothly recentres on pointer leave.
- Pointer updates are coalesced with `requestAnimationFrame` and written to CSS custom properties without React state updates.
- Touch input, reduced-motion preference and the site's motion-off setting disable the magnetic movement. Keyboard focus and native button/link semantics remain on the actual controls.

## Skeleton loading

- The page-level skeleton is shown while critical logo images and document fonts are ready, with a bounded fallback so it cannot remain indefinitely.
- Profile images have independent skeleton placeholders and fade in when each image loads or errors.
- Skeletons are status-only presentation and do not replace the semantic content after loading.

## Editable content and appearance

- All supplied company copy and profile metadata are centralised in `src/content/company.ts`.
- Global glass appearance tokens and responsive styles are in `src/styles.css`.
- Runtime appearance controls expose accent palette, blur intensity, surface opacity and ambient motion. Preferences are stored in localStorage in the current browser.
- This is a front-end UI; source content changes are made directly in `src/content/company.ts`.

## Brand and image preservation

- The supplied original logo is included at `public/assets/brand/synora-original.webp` without edits.
- Team and leadership photographs are crops from the supplied company posters. The source portraits have not been retouched, recoloured or AI-replaced. Original poster files are not modified.

## Scope

UI only. No backend, database, CMS, authentication or server-side form processing.


## 10. Liquid ribbon, logo and theme refinement (2026-12-29)

- The hero water layer now contains one continuous ribbon formed by layered SVG strokes, with restrained surface highlights and three droplets. The layer is clipped to the right side of the desktop hero so the headline and body-copy column stay visually clear; on mobile it is clipped to the lower visual area behind the identity card.
- The original `synora-original.webp` is preserved as an untouched backup. `synora-transparent.png` is a background-keyed derivative that removes only the yellow field while retaining the original black/white artwork and wordmark. The site uses this transparent derivative in the header and hero identity card.
- The separate tagline under the hero identity card was removed. The eyebrow now reads `COMPANY OVERVIEW`; the tagline remains embedded in the logo artwork (header and identity card). The footer uses the company name as a wordmark instead of repeating the tagline.
- The floating bottom-right Appearance control was removed. The single Appearance button remains in the main navigation and opens the accessible appearance drawer.
- The appearance drawer now includes Light and Deep violet theme choices. Theme selection is stored with the existing appearance settings in local storage. Blur, opacity, accent and ambient-motion controls remain available.
- Deep violet dark-mode tokens and component overrides are defined under `:root[data-theme='dark']`. The transparent black logo remains legible using a pearl-white plaque in dark mode; the logo artwork itself is not recoloured.
- Build status for this refinement: dependency installation timed out in this environment; run `npm install` and `npm run build` locally to verify the current source.
