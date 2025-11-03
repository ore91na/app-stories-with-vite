import LoginModel from './Model';
import LoginView from './View';
import { alertSuccess, alertError, confirmDialog } from '../../utils/alerts';

export default class LoginPresenter {
  #model;
  #view;
  constructor() {
    this.#model = new LoginModel();
    this.#view = new LoginView();
  }

  async render() {
    return this.#view.render();
  }

  async afterRender() {
    this.#setupTabs();
    this.#setupForm();
    this.#setupLogout();
    this.#checkAuthStatus();
  }

  #setupTabs() {
    const loginTab = document.querySelector('#tab-login');
    const registerTab = document.querySelector('#tab-register');
    const nameField = document.querySelector('#register-fields');
    const submitBtn = document.querySelector('#submit-btn');

    loginTab?.addEventListener('click', () => {
      loginTab.classList.add('active');
      registerTab?.classList.remove('active');
      nameField.style.display = 'none';
      submitBtn.textContent = 'Login';
    });

    registerTab?.addEventListener('click', () => {
      registerTab.classList.add('active');
      loginTab?.classList.remove('active');
      nameField.style.display = 'block';
      submitBtn.textContent = 'Register';
    });
  }

  #setupForm() {
    const form = document.querySelector('#auth-form');
    const status = document.querySelector('#auth-status');
    const loginTab = document.querySelector('#tab-login');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.textContent = '';

      const email = document.querySelector('#email').value.trim();
      const password = document.querySelector('#password').value.trim();
      const name = document.querySelector('#name').value.trim();
      const isLogin = loginTab?.classList.contains('active');

      if (!email || !password) {
        status.textContent = 'Email dan password wajib diisi.';
        return;
      }

      if (!isLogin && !name) {
        status.textContent = 'Nama wajib diisi untuk register.';
        return;
      }

      try {
        status.textContent = isLogin ? 'Login...' : 'Register...';

        if (isLogin) {
          const token = await this.#model.login({ email, password });
          localStorage.setItem('story_token', token);
          localStorage.setItem('user_email', email);
          status.textContent = 'Login berhasil!';
          this.#showUserInfo(email);
          await alertSuccess('Berhasil', 'Login berhasil');
          window.location.hash = '#/';
        } else {
          await this.#model.register({ name, email, password });
          const token = await this.#model.login({ email, password });
          localStorage.setItem('story_token', token);
          localStorage.setItem('user_email', email);
          status.textContent = 'Register berhasil!';
          this.#showUserInfo(email);
          await alertSuccess('Berhasil', 'Registrasi berhasil');
          window.location.hash = '#/';
        }
      } catch (err) {
        status.textContent = err?.message || (isLogin ? 'Login gagal' : 'Register gagal');
        await alertError('Gagal', status.textContent);
      }
    });
  }

  #setupLogout() {
    const logoutBtn = document.querySelector('#logout-btn');
    logoutBtn?.addEventListener('click', async () => {
      const confirmed = await confirmDialog({
        title: 'Logout?',
        text: 'Kamu akan keluar dari akun.',
        confirmButtonText: 'Logout',
        cancelButtonText: 'Batal',
        icon: 'warning',
      });
      if (!confirmed) return;
      localStorage.removeItem('story_token');
      localStorage.removeItem('user_email');
      try { localStorage.removeItem('user_name'); } catch (_) {}
      this.#hideUserInfo();
      document.querySelector('#auth-status').textContent = 'Logout berhasil!';
      await alertSuccess('Berhasil', 'Logout berhasil');
      window.location.hash = '#/';
    });
  }

  #checkAuthStatus() {
    const email = localStorage.getItem('user_email');
    if (email) {
      this.#showUserInfo(email);
    }
  }

  #showUserInfo(email) {
    document.querySelector('#user-info').style.display = 'block';
    document.querySelector('#user-email').textContent = email;
    document.querySelector('#auth-form').style.display = 'none';
  }

  #hideUserInfo() {
    document.querySelector('#user-info').style.display = 'none';
    document.querySelector('#auth-form').style.display = 'block';
  }
}
