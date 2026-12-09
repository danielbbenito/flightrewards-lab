// Entry point of the frontend: find the #root div in index.html and draw the App component inside it.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css'; // Vite: importing a CSS file adds its rules to the page (no library needed)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
