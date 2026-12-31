import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';
import { handleNavigation } from './server/navigation.ts';

/** Answers ring links the way the deployed Worker does, by translating to and from Node's requests. */
const answerRingLinks: Connect.NextHandleFunction = async (req, res, next) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const response = handleNavigation(new Request(url, { method: req.method }));
  if (!response) return next();

  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(await response.text());
};

/** Makes /next and /prev work in `npm run dev` and `npm run preview`. */
const ringLinks: Plugin = {
  name: 'webring-navigation',
  configureServer: (server) => void server.middlewares.use(answerRingLinks),
  configurePreviewServer: (server) => void server.middlewares.use(answerRingLinks),
};

export default defineConfig({
  plugins: [react(), ringLinks],
  build: { outDir: 'dist/client' },
});
