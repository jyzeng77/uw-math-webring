import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.tsx';
import PlaceholderPage from './components/PlaceholderPage.tsx';
import { placeholders } from './data/placeholders.ts';
import { fontsReady } from './fonts.ts';
import { registry } from './lib/members.ts';

// The server sends this page for every address. Placeholders have their own, such as /x;
// anything else shows the homepage.
const path = location.pathname.replace(/\/$/, '');
const placeholder = placeholders.find(({ website }) => website === path);

await fontsReady(registry.members.map(({ name }) => name).join(''));

createRoot(document.getElementById('root')!).render(
  <StrictMode>{placeholder ? <PlaceholderPage {...placeholder} /> : <App />}</StrictMode>,
);
