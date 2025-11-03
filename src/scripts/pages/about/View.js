export default class AboutView {
  render() {
    return `
      <section class="container">
        <div class="about-card route-enter" aria-labelledby="about-heading">
          <h1 class="page-title" id="about-heading">Tentang Aplikasi</h1>
          <p class="muted">Aplikasi sederhana untuk melihat dan menambahkan story di peta interaktif. Desain ringan, fokus pada kemudahan.</p>

          <div class="about-hero" role="img" aria-label="Logo aplikasi">
            <img src="/images/logo.png" alt="" />
          </div>

          <div class="about-grid">
            <section class="about-section" aria-labelledby="fitur-heading">
              <h2 id="fitur-heading">Fitur Utama</h2>
              <ul class="about-list">
                <li>
                  <span class="nav-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 10.5L12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-10.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </span>
                  Navigasi SPA yang halus dan cepat.
                </li>
                <li>
                  <span class="nav-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 6.75A2.75 2.75 0 0 1 5.75 4h12.5A2.75 2.75 0 0 1 21 6.75v10.5A2.75 2.75 0 0 1 18.25 20H5.75A2.75 2.75 0 0 1 3 17.25V6.75Z" stroke="currentColor" stroke-width="1.5"/><path d="M3 8.5h18" stroke="currentColor" stroke-width="1.5"/></svg>
                  </span>
                  Daftar cerita terhubung dengan marker di peta.
                </li>
                <li>
                  <span class="nav-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 6h10M4 12h16M8 18h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  </span>
                  Filter pencarian untuk list dan peta.
                </li>
                <li>
                  <span class="nav-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 8a6 6 0 1 0 12 0" stroke="currentColor" stroke-width="1.5"/><path d="M12 14v7m0-12V3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  </span>
                  Tambah data: upload foto, pilih lokasi di peta.
                </li>
                <li>
                  <span class="nav-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 12v6m0-12h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" stroke="currentColor" stroke-width="1.5"/></svg>
                  </span>
                  Aksesibilitas dasar yang ramah pengguna.
                </li>
                <li>
                  <span class="nav-ico" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 7h18M7 3v18" stroke="currentColor" stroke-width="1.5"/></svg>
                  </span>
                  Desain responsif di mobile hingga desktop.
                </li>
              </ul>
            </section>

            <section class="about-section" aria-labelledby="pakai-heading">
              <h2 id="pakai-heading">Cara Menggunakan</h2>
              <ol class="about-steps">
                <li>
                  <span class="step-badge" aria-hidden="true">1</span>
                  Buka Beranda untuk melihat daftar dan peta.
                </li>
                <li>
                  <span class="step-badge" aria-hidden="true">2</span>
                  Gunakan Filter untuk mencari cerita yang kamu butuhkan.
                </li>
                <li>
                  <span class="step-badge" aria-hidden="true">3</span>
                  Tambah cerita: unggah foto, isi deskripsi, pilih lokasi.
                </li>
                <li>
                  <span class="step-badge" aria-hidden="true">4</span>
                  Opsional: login/register untuk simpan ke Story API.
                </li>
              </ol>
            </section>
          </div>
        </div>
      </section>
    `;
  }

  async afterRender() {
    const heading = document.querySelector('#about-heading');
    heading?.focus?.();
  }
}
