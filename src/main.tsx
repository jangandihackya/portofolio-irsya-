import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './contexts/LanguageContext.tsx';
import { CollabProvider } from './contexts/CollabContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <CollabProvider>
      <App />
    </CollabProvider>
  </LanguageProvider>,
);
