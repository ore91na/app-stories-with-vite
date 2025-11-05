// CSS imports
import '../styles/styles.css';
import 'sweetalert2/dist/sweetalert2.min.css';
import feather from 'feather-icons';

import App from './pages/app';
import { confirmDialog, alertSuccess, alertError, alertInfo } from './utils/alerts';
import CONFIG from './config';

// Expose feather globally for existing code paths and templates
try { window.feather = feather; } catch (_) {}

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize Feather Icons
  if (typeof feather !== 'undefined') {
    feather.replace();
  }

// ===== PWA Install (beforeinstallprompt) =====
let __deferredInstallPrompt = null;
function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    __deferredInstallPrompt = e;
    ensureInstallButton(true);
  });
  window.addEventListener('appinstalled', async () => {
    __deferredInstallPrompt = null;
    ensureInstallButton(false);
    await alertSuccess('Terpasang', 'Aplikasi berhasil diinstal.');
  });
  // Render button (hidden by default) so layout is stable
  ensureInstallButton(false);
}

function ensureInstallButton(show) {
  const header = document.querySelector('.main-header.container');
  if (!header) return;
  let btn = document.querySelector('#install-btn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'install-btn';
    btn.type = 'button';
    btn.className = 'nav-logout-btn';
    btn.style.marginRight = '8px';
    btn.textContent = 'Install App';
    btn.addEventListener('click', async () => {
      if (!__deferredInstallPrompt) {
        await alertInfo('Install App', 'Jika tombol tidak muncul, gunakan ikon Install di address bar Chrome atau Menu \'⋮\' > Install App.');
        return;
      }
      const promptEvent = __deferredInstallPrompt;
      __deferredInstallPrompt = null;
      ensureInstallButton(false);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome !== 'accepted') {
          await alertInfo('Pemasangan dibatalkan', 'Anda dapat memasang aplikasi nanti.');
        }
      } catch (_) {}
    });
    header.insertBefore(btn, document.querySelector('#drawer-button'));
  }
  btn.style.display = '';
}

  const app = new App({
    content: document.querySelector('#main-content'),
    drawerButton: document.querySelector('#drawer-button'),
    navigationDrawer: document.querySelector('#navigation-drawer'),
  });
  if (import.meta.env && import.meta.env.PROD) {
    // Service Worker will be registered by vite-plugin-pwa (injectRegister)
  } else {
    try {
      const regs = await (navigator.serviceWorker && navigator.serviceWorker.getRegistrations ? navigator.serviceWorker.getRegistrations() : Promise.resolve([]));
      if (Array.isArray(regs) && regs.length) {
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (typeof caches !== 'undefined' && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (_) {}
  }
  ensureUserChip();
  ensurePushToggle();
  setupInstallPrompt();
  updateAuthUI();
  setupToastSystem();
  setupSkipToContent();
  await app.renderPage();

  window.addEventListener('hashchange', async () => {
    await app.renderPage();
    updateAuthUI();
    // Re-render Feather icons after page change
    if (typeof feather !== 'undefined') {
      feather.replace();
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'story_token' || e.key === 'user_email') updateAuthUI();
  });
});

async function registerServiceWorkerAndNotifications() {
  try {
    if ('serviceWorker' in navigator) {
      const swUrl = (import.meta.env && import.meta.env.DEV) ? 'sw-dev.js' : 'sw.js';
      const reg = await navigator.serviceWorker.register(swUrl, { scope: '/' });
      // store for later use
      window.__swReg = reg;
      try { await navigator.serviceWorker.ready; } catch (_) {}
      return reg;
    }
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      // optional: simple fallback toast if denied
      if (perm === 'denied') {
        // no-op; user can enable later
      }
    }
  } catch (err) {
    // ignore registration errors silently
  }
  return null;
}

// Helper to trigger local notification via SW message (for API-triggered flows)
export async function notifyViaServiceWorker({ title = 'Notification', body = '', data = {} } = {}) {
  try {
    const reg = window.__swReg || (await navigator.serviceWorker.getRegistration());
    if (reg && reg.active) {
      reg.active.postMessage({ type: 'notify', title, body, data });
      return true;
    }
  } catch (_) {}
  return false;
}

function ensureUserChip() {
  const header = document.querySelector('.main-header.container');
  if (!header) return;
  let chip = document.querySelector('#user-chip');
  if (!chip) {
    chip = document.createElement('div');
    chip.id = 'user-chip';
    chip.className = 'user-chip';
    header.insertBefore(chip, document.querySelector('#drawer-button'));
  }
}

function ensurePushToggle() {
  const header = document.querySelector('.main-header.container');
  if (!header) return;
  let btn = document.querySelector('#push-toggle');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'push-toggle';
    btn.type = 'button';
    btn.className = 'nav-logout-btn';
    btn.style.marginRight = '8px';
    header.insertBefore(btn, document.querySelector('#drawer-button'));
  }
  updatePushToggleUI();
  btn.addEventListener('click', async () => {
    const enabled = await isPushSubscribed();
    if (enabled) {
      await unsubscribePush();
    } else {
      await subscribePush();
    }
    updatePushToggleUI();
  });
}

function updatePushToggleUI() {
  const btn = document.querySelector('#push-toggle');
  if (!btn) return;
  isPushSubscribed().then((enabled) => {
    btn.textContent = enabled ? 'Disable Push' : 'Enable Push';
  }).catch(() => { btn.textContent = 'Enable Push'; });
}

async function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function isPushSubscribed() {
  if (!(await isPushSupported())) return false;
  const reg = window.__swReg || (await navigator.serviceWorker.getRegistration());
  if (!reg) return false;
  const sub = await reg.pushManager.getSubscription();
  return !!sub;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function subscribePush() {
  if (!(await isPushSupported())) {
    await alertInfo('Push tidak didukung', 'Browser tidak mendukung Push API.');
    return false;
  }
  if (Notification.permission !== 'granted') {
    const p = await Notification.requestPermission();
    if (p !== 'granted') {
      await alertError('Izin dibutuhkan', 'Izinkan notifikasi untuk mengaktifkan push.');
      return false;
    }
  }
  const key = (CONFIG?.VAPID_PUBLIC_KEY || '').trim();
  if (!key) {
    await alertInfo('VAPID belum diisi', 'Langganan push server tidak diaktifkan. Notifikasi lokal tetap tersedia.');
    return false;
  }
  let reg = window.__swReg || (await navigator.serviceWorker.getRegistration());
  if (!reg) {
    reg = await registerServiceWorkerAndNotifications();
  }
  if (!reg) {
    await alertError('Gagal', 'Service worker belum terdaftar.');
    return false;
  }
  try {
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    });
    try { localStorage.setItem('push_subscription', JSON.stringify(sub)); } catch (_) {}
    // Minimal: jika sudah login, daftarkan subscription ke Story API
    try {
      const token = (typeof localStorage !== 'undefined' && localStorage.getItem('story_token')) || '';
      if (token) {
        // Only send endpoint and keys, exclude expirationTime as per API requirements
        const { endpoint, keys } = (typeof sub.toJSON === 'function') ? sub.toJSON() : sub;
        const payload = { endpoint, keys };
        const resp = await fetch(`${CONFIG.BASE_URL}/notifications/subscribe`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) {
          // Jangan ganggu flow lain: tampilkan pesan ringan jika gagal
          let msg = '';
          try { const j = await resp.json(); msg = j?.message || ''; } catch (_) {}
          console.warn('Notif subscribe gagal:', msg || resp.statusText);
        }
      }
    } catch (_) { /* no-op: tidak mengganggu alur utama */ }
    await alertSuccess('Push aktif', 'Langganan push berhasil dibuat.');
    return true;
  } catch (err) {
    await alertError('Gagal subscribe', err?.message || 'Tidak dapat membuat langganan push.');
    return false;
  }
}

async function unsubscribePush() {
  const reg = window.__swReg || (await navigator.serviceWorker.getRegistration());
  if (!reg) return false;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return false;
  try {
    await sub.unsubscribe();
    try { localStorage.removeItem('push_subscription'); } catch (_) {}
    await alertSuccess('Push nonaktif', 'Langganan push dinonaktifkan.');
    return true;
  } catch (err) {
    await alertError('Gagal unsubscribe', err?.message || 'Tidak dapat menonaktifkan langganan push.');
    return false;
  }
}

function updateAuthUI() {
  const token = (typeof localStorage !== 'undefined' && localStorage.getItem('story_token')) || '';
  const email = (typeof localStorage !== 'undefined' && localStorage.getItem('user_email')) || '';
  // Prefer username if present; if missing but email exists, derive from email prefix and persist for consistency
  let userName = (typeof localStorage !== 'undefined' && localStorage.getItem('user_name')) || '';
  if (!userName && email) {
    const derived = (email.split('@')[0] || '').trim();
    if (derived) {
      userName = derived;
      try { localStorage.setItem('user_name', userName); } catch (_) {}
    }
  }

  // Update nav Login/Logout (target stable container)
  const authLi = document.querySelector('#nav-auth-item');
  if (authLi) {
    authLi.innerHTML = '';
    if (token) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-logout-btn';
      btn.setAttribute('aria-label', 'Logout');
      const ico = document.createElement('i');
      ico.className = 'nav-ico';
      ico.setAttribute('data-feather', 'log-out');
      ico.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = 'Logout';
      btn.appendChild(ico);
      btn.appendChild(label);
      btn.addEventListener('click', async () => {
        const confirmed = await confirmDialog({
          title: 'Logout?',
          text: 'Kamu akan keluar dari akun.',
          confirmButtonText: 'Logout',
          cancelButtonText: 'Batal',
          icon: 'warning',
        });
        if (!confirmed) return;
        try {
          localStorage.removeItem('story_token');
          localStorage.removeItem('user_email');
        } catch (_) {}
        await alertSuccess('Berhasil logout');
        updateAuthUI();
        window.location.hash = '#/';
      });
      authLi.appendChild(btn);
      if (typeof feather !== 'undefined') feather.replace();
    } else {
      const link = document.createElement('a');
      link.href = '#/login';
      link.id = 'nav-auth-link';
      const ico = document.createElement('i');
      ico.className = 'nav-ico';
      ico.setAttribute('data-feather', 'log-in');
      ico.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = 'Login';
      link.appendChild(ico);
      link.appendChild(label);
      authLi.appendChild(link);
      if (typeof feather !== 'undefined') feather.replace();
    }
  }

  // Update user chip
  const chip = document.querySelector('#user-chip');
  if (chip) {
    if (token && (userName || email)) {
      chip.style.display = '';
      chip.textContent = userName || email;
      chip.setAttribute('title', userName || email);
    } else {
      chip.style.display = 'none';
      chip.textContent = '';
    }
  }
}

function setupToastSystem() {
  let container = document.querySelector('#toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  window.addEventListener('toast', (e) => {
    const { message, type } = e.detail || {};
    if (message) showToast(message, type);
  });
}

function showToast(message, type = 'success') {
  const container = document.querySelector('#toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function setupSkipToContent() {
  const skipLink = document.querySelector('a.sr-only[href="#main-content"]');
  if (!skipLink) return;
  
  skipLink.addEventListener('click', (e) => {
    const target = document.querySelector('#main-content');
    if (target) {
      e.preventDefault();
      // Add a small delay to ensure DOM is ready
      setTimeout(() => {
        target.focus();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  });
}
