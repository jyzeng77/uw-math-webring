# MVP validation

- `npm test`: navigation/model tests and deployment adapter test.
- `npm run build`: strict TypeScript check, Vite frontend, bundled deployment Worker.
- Browser: homepage layout, search, combined status filtering, profile selection, embed member selection, and successful HTML clipboard copy checked.
- Browser has WebGL disabled (`GL_RENDERER = Disabled`); the error boundary and continued directory use were verified. Actual 3D appearance, node picking, and camera movement still need a WebGL-capable browser check. Do not treat this prototype's 3D experience as visually signed off.
- Responsive CSS and opt-in mobile/reduced-motion scene behavior are implemented; no physical mobile device test performed.
- No public deployment or live Cloudflare routing test performed.
- Build reports a large lazy-loaded Three.js chunk, which is expected; the directory and embed UI load separately.
