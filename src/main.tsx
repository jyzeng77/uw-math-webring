import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jost/400.css';
import '@fontsource/jost/400-italic.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './styles.css';
import App from './App.tsx';
import PlaceholderPage from './components/PlaceholderPage.tsx';
import { placeholders } from './data/placeholders.ts';

// The server sends this page for every address. Placeholders have their own, such as /x;
// anything else shows the homepage.
const path = location.pathname.replace(/\/$/, '');
const placeholder = placeholders.find(({ website }) => website === path);

createRoot(document.getElementById('root')!).render(
  <StrictMode>{placeholder ? <PlaceholderPage {...placeholder} /> : <App />}</StrictMode>,
);
