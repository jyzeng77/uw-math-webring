import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleNavigation } from './server/navigation.ts';
const navigation: Plugin = {
  name: 'webring-navigation',
  configureServer(server) { server.middlewares.use(async (req,res,next) => {
    const response = handleNavigation(new Request(new URL(req.url ?? '/', 'http://localhost'), {method:req.method}));
    if (!response) return next();
    res.statusCode = response.status;
    response.headers.forEach((value,key) => res.setHeader(key,value));
    res.end(await response.text());
  }); },
  configurePreviewServer(server) { server.middlewares.use(async (req,res,next) => {
    const response = handleNavigation(new Request(new URL(req.url ?? '/', 'http://localhost'), {method:req.method}));
    if (!response) return next();
    res.statusCode = response.status;
    response.headers.forEach((value,key) => res.setHeader(key,value));
    res.end(await response.text());
  }); }
};
export default defineConfig({plugins:[react(),navigation],build:{outDir:'dist/client'}});
