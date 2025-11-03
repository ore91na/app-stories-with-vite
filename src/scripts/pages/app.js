import routes from '../routes/routes';
import { getActiveRoute } from '../routes/url-parser';

class App {
  #content = null;
  #drawerButton = null;
  #navigationDrawer = null;
  #backdrop = null;
  #animId = 0;

  constructor({ navigationDrawer, drawerButton, content }) {
    this.#content = content;
    this.#drawerButton = drawerButton;
    this.#navigationDrawer = navigationDrawer;
    this.#backdrop = document.getElementById('nav-backdrop');

    this.#setupDrawer();
  }

  #setupDrawer() {
    this.#drawerButton.addEventListener('click', () => {
      const isOpen = this.#navigationDrawer.classList.toggle('open');
      this.#drawerButton.setAttribute('aria-expanded', String(isOpen));
      if (this.#backdrop) {
        this.#backdrop.classList.toggle('show', isOpen);
        this.#backdrop.setAttribute('aria-hidden', String(!isOpen));
      }
    });

    document.body.addEventListener('click', (event) => {
      if (!this.#navigationDrawer.contains(event.target) && !this.#drawerButton.contains(event.target)) {
        this.#navigationDrawer.classList.remove('open');
        this.#drawerButton.setAttribute('aria-expanded', 'false');
        if (this.#backdrop) {
          this.#backdrop.classList.remove('show');
          this.#backdrop.setAttribute('aria-hidden', 'true');
        }
      }

      this.#navigationDrawer.querySelectorAll('a').forEach((link) => {
        if (link.contains(event.target)) {
          this.#navigationDrawer.classList.remove('open');
          this.#drawerButton.setAttribute('aria-expanded', 'false');
          if (this.#backdrop) {
            this.#backdrop.classList.remove('show');
            this.#backdrop.setAttribute('aria-hidden', 'true');
          }
        }
      });
    });

    this.#backdrop?.addEventListener('click', () => {
      this.#navigationDrawer.classList.remove('open');
      this.#drawerButton.setAttribute('aria-expanded', 'false');
      this.#backdrop.classList.remove('show');
      this.#backdrop.setAttribute('aria-hidden', 'true');
    });
  }

  async #runTransition(doRender) {
    this.#animId += 1;
    const id = this.#animId;
    const el = this.#content;

    // If View Transitions API is available, prefer it
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      // Small loading hint while the DOM updates inside the transition
      el.classList.add('is-loading');
      try {
        // @ts-ignore - startViewTransition is experimental
        const vt = document.startViewTransition(async () => {
          if (id !== this.#animId) return; // canceled by newer nav
          await doRender();
        });
        await vt.finished.catch(() => {});
      } finally {
        el.classList.remove('is-loading');
      }
      return;
    }

    // Fallback: CSS-based enter/exit animations
    const waitAnim = (timeoutMs) => {
      return new Promise((resolve) => {
        let done = false;
        const onEnd = (e) => {
          if (done) return;
          if (id !== this.#animId) return resolve();
          if (e?.target !== el) return;
          done = true;
          el.removeEventListener('animationend', onEnd);
          resolve();
        };
        el.addEventListener('animationend', onEnd, { once: true });
        setTimeout(() => {
          if (done) return;
          done = true;
          el.removeEventListener('animationend', onEnd);
          resolve();
        }, timeoutMs);
      });
    };

    el.classList.remove('route-enter', 'route-exit', 'main-fade-in', 'main-fade-out');
    el.classList.add('route-exit');
    await waitAnim(320);
    if (id !== this.#animId) return;

    el.classList.add('is-loading');
    try {
      await doRender();
    } finally {
      el.classList.remove('is-loading');
    }
    if (id !== this.#animId) return;

    el.classList.remove('route-exit');
    el.classList.add('route-enter');
    await waitAnim(360);
    if (id !== this.#animId) return;
    el.classList.remove('route-enter');
  }

  async renderPage() {
    const url = getActiveRoute();
    let page = routes[url];
    if (!page) page = routes['/'];

    const doRender = async () => {
      try {
        const html = await page.render();
        this.#content.innerHTML = html || '';
        await page.afterRender();
      } catch (err) {
        console.error('Render error:', err);
        this.#content.innerHTML = `
          <section class="container">
            <div class="empty">Gagal memuat halaman. Silakan muat ulang atau cek Console untuk detail.</div>
          </section>`;
      }
    };

    await this.#runTransition(doRender);
  }
}

export default App;
