import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import { usesHashRoutes } from './seo';
import '@tablio/react/style.css';
import './styles.css';
import './site.css';
import './glass.css';

const base = import.meta.env.BASE_URL;
if (!usesHashRoutes) {
  // Until 0.7 addresses looked like /#/docs. Links in published packages and archived docs still do.
  const redirect = () => {
    if (location.hash.startsWith('#/')) history.replaceState(null, '', base + location.hash.slice(2));
    else if (location.pathname === `${base}index.html`) history.replaceState(null, '', base + location.search + location.hash);
    else return false;
    return true;
  };
  redirect();
  window.addEventListener('hashchange', () => { if (redirect()) location.reload(); });
}

// The prerendered HTML is for search engines and the first paint. React replaces it, because themes and dates differ per reader.
createRoot(document.getElementById('root')!).render(
  <StrictMode>{usesHashRoutes ? <HashRouter><App /></HashRouter> : <BrowserRouter basename={base}><App /></BrowserRouter>}</StrictMode>,
);
