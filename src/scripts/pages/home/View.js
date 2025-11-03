import markerUrl from 'leaflet/dist/images/marker-icon.png';

/**
 * View - Presentation Layer
 * Bertanggung jawab untuk rendering HTML
 */
export default class HomeView {
  /**
   * Render HTML untuk home page
   * @returns {string} HTML string
   */
  render() {
    return `
      <section class="container page-grid">
        <section aria-labelledby="list-heading">
          <div class="page-card">
            <div class="filters" role="search">
              <label for="filter-input">Filter</label>
              <input id="filter-input" name="filter" type="search" placeholder="Cari nama, deskripsi, atau kota..." />
            </div>
            <h2 id="list-heading" class="section-title">Daftar Data</h2>
            <div class="list-toolbar" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;flex-wrap:wrap;">
              <button id="btn-all" type="button" class="nav-logout-btn">Semua</button>
              <button id="btn-saved" type="button" class="nav-logout-btn">Tersimpan</button>
              <label for="sort-by" style="margin-left:auto;opacity:.85;">Urutkan</label>
              <select id="sort-by" class="nav-logout-btn" style="padding:6px 10px;">
                <option value="time" selected>Waktu</option>
                <option value="name">Nama</option>
                <option value="city">Kota</option>
              </select>
              <select id="sort-order" class="nav-logout-btn" style="padding:6px 10px;">
                <option value="desc" selected>Desc</option>
                <option value="asc">Asc</option>
              </select>
            </div>
            <div id="list" class="list" aria-live="polite"></div>
          </div>
        </section>
        <section aria-labelledby="map-heading">
          <h2 id="map-heading" class="section-title">Peta</h2>
          <div id="map" class="map-container" role="application" aria-label="Peta lokasi"></div>
        </section>
      </section>
    `;
  }

  /**
   * Render list of stories
   * @param {Array} stories - Array of stories
   * @param {string} query - Search query
   */
  renderList(stories, query = '') {
    const list = document.querySelector('#list');
    if (!list) return;

    if (!stories || stories.length === 0) {
      list.innerHTML = query
        ? `<div class="empty">Tidak ada hasil untuk "${query}".</div>`
        : '<div class="empty">Belum ada data untuk ditampilkan.</div>';
      return;
    }

    list.innerHTML = stories
      .map(
        (story) => `
        <article class="card" tabindex="0" data-id="${story.id}">
          <img src="${story.imageUrl || markerUrl}" alt="Gambar ${story.name || 'story'}" />
          <div>
            <h3>${story.name || '-'}</h3>
            <p class="desc">${story.description || ''}</p>
            <p class="meta"><strong>Kota:</strong> <span data-city-for="${story.id}">${story.city || 'Mencari kota…'}</span></p>
            <div style="margin-top:8px;display:flex;gap:8px;">
              <button class="save-btn" data-id="${story.id}" data-action="${story._saved ? 'unsave' : 'save'}">${story._saved ? 'Hapus' : 'Simpan'}</button>
            </div>
          </div>
        </article>`
      )
      .join('');
  }

  /**
   * Update city text untuk specific story
   * @param {string} id - Story ID
   * @param {string} city - City name
   */
  updateCity(id, city) {
    const span = document.querySelector(`[data-city-for="${id}"]`);
    if (span) span.textContent = city || '-';
  }

  /**
   * Highlight list item by ID
   * @param {string} id - Story ID
   */
  highlightListItem(id) {
    const list = document.querySelector('#list');
    list.querySelectorAll('[data-id]')?.forEach((el) => {
      el.style.outline = el.getAttribute('data-id') === String(id) ? '2px solid #2563eb' : 'none';
    });
  }

  /**
   * Show loading state
   */
  showLoading() {
    const listEl = document.querySelector('#list');
    if (listEl) listEl.innerHTML = '<p>Sedang memuat data…</p>';
  }

  /**
   * Show error message (without replacing list content)
   * @param {string} message - Error message
   * @returns {boolean} true if list already has content
   */
  showError(message) {
    const listEl = document.querySelector('#list');
    if (!listEl) return false;
    
    // Don't overwrite if list already has content (demo data case)
    if (listEl.querySelectorAll('article').length > 0) {
      // Just add message as a banner at top
      const banner = document.createElement('div');
      banner.className = 'empty';
      banner.style.backgroundColor = 'var(--warm)';
      banner.style.padding = '12px';
      banner.style.borderRadius = '8px';
      banner.style.marginBottom = '12px';
      banner.textContent = message;
      listEl.insertBefore(banner, listEl.firstChild);
      return true;
    }
    
    listEl.innerHTML = `<p>${message}</p>`;
    return false;
  }
}

