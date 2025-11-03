import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import markerUrl from 'leaflet/dist/images/marker-icon.png';
import markerRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';
import HomeModel from './Model';
import HomeView from './View';
import CONFIG from '../../config';
import { saveStory as idbSave, getAllStories as idbGetAll, deleteStory as idbDelete, isSaved as idbIsSaved } from '../../utils/idb';

const DefaultMarkerIcon = L.icon({
  iconUrl: markerUrl,
  iconRetinaUrl: markerRetinaUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

/**
 * Presenter - Business Logic Layer
 * Mengkoordinasikan antara Model dan View
 */
export default class HomePresenter {
  #model;
  #view;
  #map;
  #markersLayer;
  #activeMarkerId;
  #data;
  #resizeObs;
  #viewMode;
  #savedCache;
  #initModalOnce;

  constructor() {
    this.#model = new HomeModel();
    this.#view = new HomeView();
    this.#data = [];
    this.#viewMode = 'all';
    this.#savedCache = [];
    this.#initModalOnce = false;
  }

  #ensureImageModal() {
    if (this.#initModalOnce) return;
    this.#initModalOnce = true;
    let overlay = document.getElementById('img-modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'img-modal-overlay';
      overlay.className = 'img-modal-overlay';
      overlay.innerHTML = `
        <div class="img-modal" role="dialog" aria-modal="true">
          <button type="button" class="img-modal-close" aria-label="Tutup">×</button>
          <img id="img-modal-img" alt="Pratinjau gambar" />
        </div>`;
      document.body.appendChild(overlay);
      const closeBtn = overlay.querySelector('.img-modal-close');
      const close = () => overlay.classList.remove('open');
      closeBtn.addEventListener('click', close);
      overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    }
  }

  #openImageModal(src, alt = 'Gambar') {
    const overlay = document.getElementById('img-modal-overlay');
    const img = document.getElementById('img-modal-img');
    if (!overlay || !img) return;
    img.src = src;
    img.alt = alt || 'Gambar';
    overlay.classList.add('open');
  }

  #setupImageClickHandlers() {
    const list = document.querySelector('#list');
    if (list && !list.__imgDelegated) {
      list.__imgDelegated = true;
      list.addEventListener('click', (e) => {
        const t = e.target;
        if (t && t.tagName === 'IMG') {
          const card = t.closest('article.card');
          const alt = (card && card.querySelector('h3')?.textContent) || 'Gambar';
          const src = t.getAttribute('src');
          if (src) this.#openImageModal(src, alt);
        }
      });
    }
    if (!document.__popupImgDelegated) {
      document.__popupImgDelegated = true;
      document.addEventListener('click', (e) => {
        const el = e.target;
        if (el && el.classList && el.classList.contains('popup-img')) {
          const src = el.getAttribute('src');
          const alt = (el.closest('.popup-card')?.querySelector('.popup-body strong')?.textContent) || 'Gambar';
          if (src) this.#openImageModal(src, alt);
        }
      });
    }
  }

  async #prefetchAndCacheImages(stories) {
    try {
      const urls = [];
      for (const s of stories || []) {
        const u = (s && s.imageUrl) || '';
        if (typeof u === 'string' && u.startsWith('http')) urls.push(u);
        if (urls.length >= 40) break;
      }
      if (!urls.length || !('caches' in window)) return;
      const cache = await caches.open('image-cache');
      await Promise.all(urls.map(async (u) => {
        try {
          const req = new Request(u, { mode: 'no-cors' });
          const res = await fetch(req);
          if (res && (res.ok || res.type === 'opaque')) await cache.put(req, res.clone());
        } catch (_) {}
      }));
    } catch (_) {}
  }

  #prefetchTiles() {
    try {
      if (!navigator.onLine || !this.#map) return;
      const z = this.#map.getZoom();
      const center = this.#map.getCenter();
      const lat = center.lat * Math.PI / 180;
      const n = Math.pow(2, z);
      const xt = Math.floor(((center.lng + 180) / 360) * n);
      const yt = Math.floor((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2 * n);
      const around = 1;
      const urls = [];
      for (let dx = -around; dx <= around; dx++) {
        for (let dy = -around; dy <= around; dy++) {
          const x = xt + dx;
          const y = yt + dy;
          if (x < 0 || y < 0) continue;
          urls.push(`https://a.tile.openstreetmap.org/${z}/${x}/${y}.png`);
        }
      }
      urls.slice(0, 20).forEach((u) => { try { fetch(u).catch(() => {}); } catch (_) {} });
    } catch (_) {}
  }

  #prefetchImages(stories) {
    try {
      const urls = [];
      for (const s of stories || []) {
        const u = (s && s.imageUrl) || '';
        if (typeof u === 'string' && u.startsWith('http')) urls.push(u);
        if (urls.length >= 30) break; // cap to avoid excessive requests
      }
      urls.forEach((u) => {
        try { fetch(u, { mode: 'no-cors', cache: 'no-store' }).catch(() => {}); } catch (_) {}
      });
    } catch (_) {}
  }

  /**
   * Render initial view
   * @returns {Promise<string>} HTML string
   */
  async render() {
    return this.#view.render();
  }

  /**
   * Initialize after render - handle data loading and UI setup
   */
  async afterRender() {
    // Initialize map first (always, regardless of data)
    this.#initMap();

    // Set up image modal once
    this.#ensureImageModal();

    this.#view.showLoading();

    // Try to fetch data
    try {
      this.#data = await this.#model.fetchStories();
      await this.displayStories(this.#data);
    } catch (error) {
      this.#data = [];
      console.error('Failed to fetch stories:', error);

      const errMsg = String(error?.message || error || '');
      if (errMsg.includes('401')) {
        // Show demo data first
        const demo = [
          { id: 'demo-1', name: 'Demo Place A', description: 'Contoh deskripsi A', city: 'Jakarta', lat: -6.21462, lng: 106.84513 },
          { id: 'demo-2', name: 'Demo Place B', description: 'Contoh deskripsi B', city: 'Tangerang', lat: -6.17833, lng: 106.63 },
        ];
        await this.displayStories(demo);
        // Then show info message without replacing list
        this.#view.showError('Data membutuhkan otentikasi (401). Menampilkan data demo untuk peninjauan. Silakan login untuk melihat data asli.');
      } else {
        // Offline fallback: show saved items from IDB if available
        try {
          const saved = await idbGetAll();
          if (Array.isArray(saved) && saved.length) {
            const normalized = saved.map((s) => ({ ...s, _saved: true }));
            await this.displayStories(normalized);
            this.#view.showError('Koneksi offline. Menampilkan item yang tersimpan.');
          } else {
            this.#view.showError(`Gagal memuat data. ${error?.message || ''} (cek console)`);
          }
        } catch (_) {
          this.#view.showError(`Gagal memuat data. ${error?.message || ''} (cek console)`);
        }
      }
    }

    this.#setupFilter();
  }

  /**
   * Display stories in list and map
   * @param {Array} stories - Array of stories
   */
  async displayStories(stories) {
    try {
      const raw = sessionStorage.getItem('last_uploaded_story_preview');
      if (raw) {
        sessionStorage.removeItem('last_uploaded_story_preview');
        try {
          const draft = JSON.parse(raw);
          if (draft && draft.imageUrl) {
            // Avoid duplicate if similar item already exists in fetched stories
            const norm = (v) => String(v || '').trim().toLowerCase();
            const distMeters = (lat1, lon1, lat2, lon2) => {
              const toRad = (d) => (d * Math.PI) / 180;
              const a1 = Number(lat1), o1 = Number(lon1), a2 = Number(lat2), o2 = Number(lon2);
              if (![a1,o1,a2,o2].every(Number.isFinite)) return NaN;
              const R = 6371000;
              const dA = toRad(a2 - a1);
              const dO = toRad(o2 - o1);
              const A = Math.sin(dA/2)**2 + Math.cos(toRad(a1))*Math.cos(toRad(a2))*Math.sin(dO/2)**2;
              const c = 2 * Math.atan2(Math.sqrt(A), Math.sqrt(1-A));
              return R * c;
            };
            const exists = (stories || []).some((s) => {
              const sameDesc = norm(s?.description) === norm(draft.description);
              const sameName = norm(s?.name) === norm(draft.name);
              const sameCity = norm(s?.city) && norm(s?.city) === norm(draft.city);
              const d = distMeters(s?.lat, s?.lng, draft.lat, draft.lng);
              const close = Number.isFinite(d) && d <= 800; // within ~0.8 km
              // Consider duplicate if:
              // 1) close distance AND (same description OR same name), OR
              // 2) same description AND same city (when coordinates are missing or unreliable)
              return (close && (sameDesc || sameName)) || (sameDesc && sameCity);
            });
            if (!exists) {
              stories = [
                { id: draft.id || ('local-' + Date.now()), name: draft.name || '-', description: draft.description || '', imageUrl: draft.imageUrl, lat: draft.lat, lng: draft.lng, city: draft.city || '' },
                ...(stories || []),
              ];
            }
          }
        } catch (_) {}
      }
    } catch (_) {}

    // mark saved
    try {
      const saved = await idbGetAll();
      const savedMap = new Map(saved.map((s) => [String(s.id), true]));
      stories.forEach((s) => { s._saved = !!savedMap.get(String(s.id)); });
    } catch (_) {}
    this.#view.renderList(stories);
    this.#plotMarkers(stories);
    this.#setupListInteractions(stories);
    this.#fetchCitiesForStories(stories);
    this.#setupImageClickHandlers();
    await this.#prefetchAndCacheImages(stories);
  }

  /**
   * Setup filter input event listener
   */
  #setupFilter() {
    const filterInput = document.querySelector('#filter-input');
    if (!filterInput) return;
    const sortBySel = document.querySelector('#sort-by');
    const sortOrderSel = document.querySelector('#sort-order');

    let t = null;
    const recompute = () => {
      const query = (filterInput.value || '').toLowerCase();
      const base = this.#viewMode === 'saved' ? (this.#savedCache || []) : (this.#data || []);
      let filtered = this.#model.filterStories(base, query);
      const by = (sortBySel?.value || 'time');
      const order = (sortOrderSel?.value || 'desc');
      if (by === 'time') {
        filtered = this.#model.sortByTime(filtered, order);
      } else {
        filtered = this.#model.sortStories(filtered, by, order);
      }
      this.#view.renderList(filtered, query);
      this.#plotMarkers(filtered);
      this.#setupListInteractions(filtered);
    };

    const debounced = () => {
      if (t) clearTimeout(t);
      t = setTimeout(recompute, 200);
    };

    filterInput.addEventListener('input', debounced);
    sortBySel?.addEventListener('change', recompute);
    sortOrderSel?.addEventListener('change', recompute);

    // Toolbar All/Saved
    const btnAll = document.querySelector('#btn-all');
    const btnSaved = document.querySelector('#btn-saved');
    btnAll?.addEventListener('click', () => {
      this.#viewMode = 'all';
      recompute();
    });
    btnSaved?.addEventListener('click', async () => {
      const saved = await idbGetAll();
      const filtered = saved.map((s) => ({ ...s, _saved: true }));
      this.#savedCache = filtered;
      this.#viewMode = 'saved';
      recompute();
    });
  }

  /**
   * Setup interactions untuk list items
   * @param {Array} stories - Array of stories
   */
  #setupListInteractions(stories) {
    const list = document.querySelector('#list');
    if (!list) return;

    list.querySelectorAll('[data-id]')?.forEach((el) => {
      el.addEventListener('click', () => this.#focusMarker(el.getAttribute('data-id')));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') this.#focusMarker(el.getAttribute('data-id'));
      });
    });

    // Save/Unsave buttons
    list.querySelectorAll('.save-btn')?.forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const action = btn.getAttribute('data-action');
        const story = stories.find((s) => String(s.id) === String(id));
        if (!story) return;
        if (action === 'save') {
          await idbSave({ id: String(story.id), name: story.name, description: story.description, imageUrl: story.imageUrl, lat: story.lat, lng: story.lng, city: story.city });
        } else {
          await idbDelete(String(story.id));
        }
        // refresh current view state with current mode, filter, and sort
        const filterInput = document.querySelector('#filter-input');
        const sortBySel = document.querySelector('#sort-by');
        const sortOrderSel = document.querySelector('#sort-order');
        const query = (filterInput?.value || '').toLowerCase();
        if (this.#viewMode === 'saved') {
          const saved = await idbGetAll();
          this.#savedCache = saved.map((s) => ({ ...s, _saved: true }));
        }
        const base = this.#viewMode === 'saved' ? (this.#savedCache || []) : (this.#data || []);
        let filtered = this.#model.filterStories(base, query);
        const by = (sortBySel?.value || 'time');
        const order = (sortOrderSel?.value || 'desc');
        if (by === 'time') {
          filtered = this.#model.sortByTime(filtered, order);
        } else {
          filtered = this.#model.sortStories(filtered, by, order);
        }
        this.#view.renderList(filtered, query);
        this.#plotMarkers(filtered);
        this.#setupListInteractions(filtered);
      });
    });
  }

  /**
   * Fetch cities untuk stories yang belum punya city
   * @param {Array} stories - Array of stories
   */
  async #fetchCitiesForStories(stories) {
    for (const story of stories) {
      if (story.city) continue;
      if (typeof story.lat !== 'number' || typeof story.lng !== 'number') continue;

      try {
        const city = await this.#model.fetchCity(story.lat, story.lng);
        this.#view.updateCity(story.id, city || '-');
        story.city = city;
      } catch (error) {
        this.#view.updateCity(story.id, '-');
      }
    }
  }

  /**
   * Initialize map
   */
  #initMap() {
    const container = document.getElementById('map');
    if (!container) return;

    if (this.#map) {
      if (this.#map._container !== container) {
        try { this.#map.remove(); } catch (_) {}
        this.#map = null;
      } else {
        setTimeout(() => this.#map && this.#map.invalidateSize(), 150);
        return;
      }
    }

    this.#map = L.map(container, { zoomControl: false }).setView([-6.2, 106.816666], 11);

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.#map);

    const toner = L.tileLayer('https://stamen-tiles.a.ssl.fastly.net/toner/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: 'Map tiles by Stamen Design',
    });

    let baseLayers = { OpenStreetMap: osm, Toner: toner };

    const key = (CONFIG?.MAPTILER_KEY || '').trim();
    if (key) {
      const mtStreets = L.tileLayer(`https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=${key}`, {
        maxZoom: 20,
        attribution: '&copy; MapTiler & OpenStreetMap contributors',
      });
      const mtSatellite = L.tileLayer(`https://api.maptiler.com/maps/hybrid/{z}/{x}/{y}.jpg?key=${key}`, {
        maxZoom: 20,
        attribution: '&copy; MapTiler & OpenStreetMap contributors',
      });
      baseLayers = { ...baseLayers, 'MapTiler Streets': mtStreets, 'MapTiler Satellite': mtSatellite };
    }

    L.control.layers(baseLayers, undefined, { position: 'topright', collapsed: true }).addTo(this.#map);

    // place zoom control at top-right for consistency
    L.control.zoom({ position: 'topright' }).addTo(this.#map);

    this.#markersLayer = L.layerGroup().addTo(this.#map);

    if (this.#resizeObs) {
      try { this.#resizeObs.disconnect(); } catch (_) {}
      this.#resizeObs = null;
    }
    if ('ResizeObserver' in window) {
      this.#resizeObs = new ResizeObserver(() => {
        if (this.#map) this.#map.invalidateSize();
      });
      this.#resizeObs.observe(container);
    }

    requestAnimationFrame(() => setTimeout(() => this.#map && this.#map.invalidateSize(), 100));
    this.#prefetchTiles();
    this.#map.on('moveend', () => this.#prefetchTiles());
  }

  /**
   * Plot markers on map
   * @param {Array} items - Array of stories
   */
  #plotMarkers(items) {
    if (!this.#markersLayer) return;

    this.#markersLayer.clearLayers();
    const bounds = [];

    items.forEach((item) => {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) return;

      const lat = Number(item.lat);
      const lng = Number(item.lng);
      const marker = L.marker([lat, lng], {
        icon: DefaultMarkerIcon,
        title: item.name,
        alt: item.name,
      });

      const popupHtml = `
        <div class="popup-card">
          <img class="popup-img" src="${item.imageUrl || markerUrl}" alt="${item.name || 'image'}" />
          <div class="popup-body"><strong>${item.name}</strong><br/>${item.description || ''}</div>
        </div>`;

      marker.bindPopup(popupHtml);
      marker.on('click', () => this.#view.highlightListItem(item.id));
      marker.addTo(this.#markersLayer);
      marker._id = String(item.id);
      bounds.push([lat, lng]);

      if (this.#activeMarkerId && this.#activeMarkerId === String(item.id)) {
        marker.openPopup();
      }
    });

    if (bounds.length === 1) {
      this.#map.setView(bounds[0], 14, { animate: true });
    } else if (bounds.length > 1) {
      try {
        this.#map.fitBounds(bounds, { padding: [40, 40] });
      } catch (err) {
        // ignore fitBounds errors
      }
    }

    setTimeout(() => this.#map.invalidateSize(), 200);
  }

  /**
   * Focus marker on map when list item is clicked
   * @param {string} id - Story ID
   */
  #focusMarker(id) {
    this.#activeMarkerId = String(id);
    let target = null;

    this.#markersLayer.eachLayer((layer) => {
      if (layer._id === this.#activeMarkerId) target = layer;
    });

    if (target) {
      this.#map.setView(target.getLatLng(), 14, { animate: true });
      target.openPopup();
      this.#view.highlightListItem(id);
      const mapEl = document.getElementById('map');
      if (mapEl) {
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }
}

