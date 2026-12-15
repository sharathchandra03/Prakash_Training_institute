import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/theme.css';
import './styles/global.css';
import './styles/course-details.css';
import './styles/responsive.css';

// Keep the browser toolbar colour in step with the active theme (data-theme on <html>).
const toolbar = getComputedStyle(document.documentElement).getPropertyValue('--meta-theme-color').trim();
if (toolbar) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', toolbar);
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
