export default class SavedView {
  render() {
    return `
      <section class="container page-grid">
        <section aria-labelledby="saved-heading">
          <div class="page-card">
            <h2 id="saved-heading" class="section-title">Tersimpan</h2>
            <div id="saved-list" class="list" aria-live="polite"></div>
          </div>
        </section>
      </section>
    `;
  }

  renderList(items) {
    const list = document.querySelector('#saved-list');
    if (!list) return;
    if (!items || items.length === 0) {
      list.innerHTML = '<div class="empty">Belum ada story tersimpan.</div>';
      return;
    }
    list.innerHTML = items.map((s) => `
      <article class="card" tabindex="0" data-id="${s.id}">
        <img src="${s.imageUrl || ''}" alt="Gambar ${s.name || 'story'}" />
        <div>
          <h3>${s.name || '-'}</h3>
          <p class="desc">${s.description || ''}</p>
          <p class="meta"><strong>Lokasi:</strong> ${typeof s.lat==='number' && typeof s.lng==='number' ? `${s.lat}, ${s.lng}` : '-'}</p>
          <div style="margin-top:8px;display:flex;gap:8px;">
            <button class="open-btn" data-id="${s.id}">Buka di Beranda</button>
            <button class="delete-btn" data-id="${s.id}">Hapus</button>
          </div>
        </div>
      </article>
    `).join('');
  }
}
