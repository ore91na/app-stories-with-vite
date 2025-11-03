export default class LoginView {
  render() {
    return `
      <section class="container">
        <div class="auth-card">
          <h1 class="page-title">Login / Register</h1>

          <div id="auth-tabs" style="margin-bottom: 16px;">
            <button id="tab-login" class="tab-button active" type="button">Login</button>
            <button id="tab-register" class="tab-button" type="button">Register</button>
          </div>

          <form id="auth-form" novalidate>
            <div id="register-fields" style="display: none;" class="form-group">
              <label for="name">Nama Lengkap</label>
              <input id="name" name="name" type="text" required />
            </div>

            <div class="form-group">
              <label for="email">Email</label>
              <input id="email" name="email" type="email" required />
            </div>

            <div class="form-group">
              <label for="password">Password</label>
              <input id="password" name="password" type="password" required />
            </div>

            <div role="status" aria-live="polite" id="auth-status" class="form-status"></div>
            <button type="submit" id="submit-btn">Login</button>
          </form>

          <div id="user-info" style="display: none; margin-top: 16px;" class="user-info">
            <h3>Selamat datang!</h3>
            <p>Email: <span id="user-email"></span></p>
            <button id="logout-btn" type="button">Logout</button>
          </div>
        </div>
      </section>
    `;
  }
}
