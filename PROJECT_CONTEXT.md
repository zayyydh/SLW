# SynoraAI Labs Glassmorphism — Project Context

## Current direction
- Standalone responsive React + TypeScript + Vite website.
- Lavender / pearl liquid-glass visual style.
- One calm, flowing water ribbon behind the hero identity card; keep the copy column clear.
- Transparent logo derivative used in the header and hero card. `public/assets/brand/synora-original.webp` is the untouched source backup.
- Keep the tagline limited to the two logo lockups; do not add duplicate tagline text around the hero card or footer.
- One Appearance control in the navbar opens the appearance drawer. The drawer switches between Light and Deep violet dark mode and retains blur, opacity, accent and motion controls.

## Important files
- `src/App.tsx`: page composition, readiness, navigation, settings and theme state.
- `src/styles.css`: glassmorphism system, responsive layouts, liquid visuals and dark theme.
- `src/components/LiquidWaterLayer.tsx`: the single hero ribbon and droplets.
- `src/components/Magnetic.tsx`: local magnetic movement; do not add global cursor attraction.
- `src/components/SkeletonScreen.tsx`: page and image loading skeletons.
- `src/content/company.ts`: single source of truth for company wording and profile metadata.

## Content and brand protection
- Do not alter any company wording, names, roles, photographs, email addresses or phone numbers.
- `synora-transparent.png` removes only the yellow rectangle from the supplied logo so the mark can sit on glass surfaces. It retains the black/white artwork and wordmark.
- Keep `synora-original.webp` unchanged as the original logo backup.
- This project must remain independent from Neural Journey and Retro Residence.

## Latest changes (2026-12-29)
- One main liquid ribbon, clipped to the right side on desktop and lower visual zone on mobile.
- Transparent logo derivative wired into `company.logo`; source logo retained.
- Removed the extra tagline below the hero logo and changed the eyebrow to `COMPANY OVERVIEW`.
- Footer now shows the company wordmark without another tagline.
- Removed the floating duplicate Appearance button.
- Added persistent Light / Deep violet theme selection in the single navbar Appearance drawer.
- Build verification is pending because dependency installation was unavailable in the editing environment. Run `npm install` and `npm run build` locally.
