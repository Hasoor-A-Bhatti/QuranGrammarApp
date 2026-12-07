import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { setGlassTempo } from './components/liquid-glass';
import './index.css';
import { initNativeIOS } from './utils/nativeIos';

setGlassTempo('quick');
void initNativeIOS();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
