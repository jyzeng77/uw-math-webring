import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jost/400.css';
import '@fontsource/jost/400-italic.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './styles.css';
import App from './App';
import PlaceholderPage from './components/PlaceholderPage';
import { placeholders } from './data/placeholders';

const placeholder = placeholders.find(({ website }) => website === location.pathname.replace(/\/$/, ''));
createRoot(document.getElementById('root')!).render(<StrictMode>{placeholder ? <PlaceholderPage {...placeholder} /> : <App/>}</StrictMode>);
