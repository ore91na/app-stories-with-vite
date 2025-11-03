/**
 * View - Presentation Layer untuk Add Page
 * Bertanggung jawab untuk rendering HTML
 */
export default class AddView {
  /**
   * Render HTML untuk add page
   * @returns {string} HTML string
   */
  render() {
    return `
      <section class="container page-grid">
        <section>
          <div class="form-card">
            <h1>Tambah Data</h1>
            <div class="user-info" style="margin-bottom:12px;">
              <p><strong>Info:</strong> Untuk menyimpan data ke Story API, silakan <a href="#/login">login terlebih dahulu</a>.</p>
              <p>Tanpa login, data akan dikirim ke endpoint demo (tidak tersimpan).</p>
            </div>
            <form id="add-form" novalidate>
              <div class="form-group">
                <label for="name">Nama</label>
                <input id="name" name="name" type="text" required />
              </div>
              <div class="form-group">
                <label for="description">Deskripsi</label>
                <textarea id="description" name="description" rows="3" required></textarea>
              </div>
              <div class="form-group">
                <label for="photo">Foto</label>
                <input id="photo" name="photo" type="file" accept="image/*" capture="environment" />
                <div class="camera-controls" style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" id="open-camera" class="open-btn">Buka Kamera</button>
                  <button type="button" id="capture-photo" class="open-btn" style="display:none;">Ambil Foto</button>
                  <button type="button" id="close-camera" class="delete-btn" style="display:none;">Tutup Kamera</button>
                </div>
                <div id="camera-area" style="display:none;margin-top:8px;">
                  <video id="camera-video" playsinline autoplay style="max-width:100%;border-radius:8px;" aria-label="Pratinjau kamera"></video>
                  <canvas id="camera-canvas" style="display:none;"></canvas>
                </div>
              </div>
              <div id="photo-preview" style="margin-bottom:12px;"></div>
              <div class="filters">
                <div class="form-group">
                  <label for="lat">Latitude</label>
                  <input id="lat" name="lat" type="text" inputmode="decimal" readonly />
                </div>
                <div class="form-group">
                  <label for="lng">Longitude</label>
                  <input id="lng" name="lng" type="text" inputmode="decimal" readonly />
                </div>
              </div>
              <div role="status" aria-live="polite" id="form-status" class="form-status"></div>
              <button type="submit" class="open-btn">Kirim</button>
            </form>
          </div>
        </section>
        <section aria-labelledby="map-add-heading">
          <h2 id="map-add-heading">Pilih Lokasi pada Peta</h2>
          <div id="map" class="map-container" role="application" aria-label="Peta pilih lokasi"></div>
        </section>
      </section>
    `;
  }

  /**
   * Get form data values
   * @returns {Object} Form data
   */
  getFormData() {
    return {
      name: document.querySelector('#name').value.trim(),
      description: document.querySelector('#description').value.trim(),
      photoFile: document.querySelector('#photo').files[0] || null,
      lat: parseFloat(document.querySelector('#lat').value),
      lng: parseFloat(document.querySelector('#lng').value),
    };
  }

  /**
   * Set form status message
   * @param {string} message - Status message
   */
  setStatus(message) {
    const status = document.querySelector('#form-status');
    if (status) status.textContent = message;
  }

  /**
   * Reset form
   */
  resetForm() {
    const form = document.querySelector('#add-form');
    if (form) form.reset();

    const preview = document.querySelector('#photo-preview');
    if (preview) preview.innerHTML = '';

    document.querySelector('#lat').value = '';
    document.querySelector('#lng').value = '';
  }

  /**
   * Update latitude and longitude inputs
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   */
  updateCoordinates(lat, lng) {
    const latInput = document.querySelector('#lat');
    const lngInput = document.querySelector('#lng');
    if (latInput) latInput.value = lat.toFixed(6);
    if (lngInput) lngInput.value = lng.toFixed(6);
  }

  /**
   * Setup photo preview
   * @param {HTMLElement} container - Container element
   */
  setupPhotoPreview(container) {
    const photoInput = document.querySelector('#photo');
    if (!photoInput) return;

    const preview = document.querySelector('#photo-preview');
    container.insertBefore(preview, container.querySelector('.filters'));

    photoInput.addEventListener('change', () => {
      const file = photoInput.files[0];
      preview.innerHTML = '';
      if (file) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = 'Preview foto';
        img.style.maxWidth = '160px';
        img.style.borderRadius = '8px';
        preview.appendChild(img);
      }
    });
  }
}

