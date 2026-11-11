# MVP validation

- `npm test`: navigation/model tests and deployment adapter test.
- `npm run build`: strict TypeScript check, Vite frontend, bundled deployment Worker.
- Browser: homepage layout, search, combined status filtering, profile selection, embed member selection, and successful HTML clipboard copy checked.
- Browser has WebGL disabled (`GL_RENDERER = Disabled`); the error boundary and continued directory use were verified. Actual 3D appearance, node picking, and camera movement still need a WebGL-capable browser check. Do not treat this prototype's 3D experience as visually signed off.
- Responsive CSS and opt-in scene behavior on all devices are implemented; no physical mobile device test performed.
- No public deployment or live Cloudflare routing test performed.
- Build reports a large lazy-loaded Three.js chunk, which is expected; the directory and embed UI load separately.

## Academic design variations

Three layouts are available through `?design=faculty`, `?design=seminar`, and `?design=index`. Reviewed all three in the preview browser. Verified combined year/status search, URL state persistence while switching layouts, no-result reset, embed selection, and successful clipboard copy. The 3D module remains collapsed and lazy-loaded. Mobile layouts use a stacked header/sidebar and horizontally scrollable roster; no physical mobile-device check performed.

Reviewed the interface against Frontend Design and the local Web Design Guidelines: semantic roster tables, visible focus, input labels/names/autocomplete, a skip link, plain navigation anchors, white-background contrast with Math digital pink, tabular numeric years, and no unprompted animation. Barlow Condensed is bundled locally rather than fetched from a font service. References and design decisions are in `design-directions.md`.
