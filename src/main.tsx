import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { setGlassTempo } from './components/liquid-glass';
import './index.css';
import { initAppleG2Curves } from './utils/appleG2';
import { initNativeIOS } from './utils/nativeIos';

setGlassTempo('quick');
initAppleG2Curves();
void initNativeIOS();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
