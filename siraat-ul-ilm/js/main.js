import { SiraatApp } from './app.js';

const app = new SiraatApp();
window.siraatApp = app;

app.init().catch((error) => {
  console.error('Failed to initialize Siraat ul Ilm:', error);
  const root = document.getElementById('view');
  if (root) {
    root.innerHTML = `
      <section style="padding:2rem;color:#fff">
        <h1>Unable to start Siraat ul Ilm</h1>
        <p>${error.message || 'An unexpected error occurred during initialization.'}</p>
      </section>
    `;
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./service-worker.js');
    } catch (error) {
      console.warn('Service worker registration failed:', error);
    }
  });
}
