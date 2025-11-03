import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import markerUrl from 'leaflet/dist/images/marker-icon.png';
import markerRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';
import AddModel from './Model';
import AddView from './View';
import { alertSuccess, alertError } from '../../utils/alerts';
import CONFIG from '../../config';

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
 * Presenter - Business Logic Layer untuk Add Page
 * Mengkoordinasikan antara Model dan View
 */
export default class AddPresenter {
  #model;
  #view;
  #map;
  #marker;
  #mediaStream;
  #videoEl;
  #canvasEl;
  #openBtn;
  #captureBtn;
  #closeBtn;
  #cameraArea;

  constructor() {
    this.#model = new AddModel();
    this.#view = new AddView();
  }

  /**
   * Render initial view
   * @returns {Promise<string>} HTML string
   */
  async render() {
    return this.#view.render();
  }

  /**
   * Initialize after render
   */
  async afterRender() {
    this.#marker = null;
    this.#initMap();

    const form = document.querySelector('#add-form');
    if (form) {
      // Setup photo preview
      this.#view.setupPhotoPreview(form);

      // Handle form submission
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.#handleSubmit();
      });
    }

    // Setup camera elements & handlers
    this.#videoEl = document.getElementById('camera-video');
    this.#canvasEl = document.getElementById('camera-canvas');
    this.#openBtn = document.getElementById('open-camera');
    this.#captureBtn = document.getElementById('capture-photo');
    this.#closeBtn = document.getElementById('close-camera');
    this.#cameraArea = document.getElementById('camera-area');

    this.#openBtn?.addEventListener('click', () => this.#startCamera());
    this.#captureBtn?.addEventListener('click', () => this.#capturePhoto());
    this.#closeBtn?.addEventListener('click', () => this.#stopCamera());

    // Ensure cleanup when navigating away
    const stopOnNav = () => this.#stopCamera();
    window.addEventListener('hashchange', stopOnNav, { once: true });
    window.addEventListener('pagehide', stopOnNav, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.#stopCamera();
    }, { once: true });
  }

  /**
   * Initialize Leaflet map
   */
  #initMap() {
    const container = document.getElementById('map');
    if (!container) return;

    if (this.#map) {
      if (this.#map._container === container) {
        setTimeout(() => this.#map && this.#map.invalidateSize(), 100);
        return;
      } else {
        if (this.#marker) {
          try { this.#map.removeLayer(this.#marker); } catch (_) {}
        }
        try { this.#map.remove(); } catch (_) {}
        this.#map = null;
        this.#marker = null;
      }
    }

    this.#map = L.map(container).setView([-6.2, 106.816666], 11);

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.#map);

    let baseLayers = { OpenStreetMap: osm };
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

    L.control.layers(baseLayers).addTo(this.#map);

    this.#map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      this.#view.updateCoordinates(lat, lng);

      if (this.#marker) {
        this.#marker.setLatLng(e.latlng);
      } else {
        this.#marker = L.marker(e.latlng, { icon: DefaultMarkerIcon }).addTo(this.#map);
      }
    });
  }

  /**
   * Handle form submission
   */
  async #handleSubmit() {
    this.#view.setStatus('');

    const formData = this.#view.getFormData();
    const validation = this.#model.validateFormData(formData);

    if (!validation.isValid) {
      this.#view.setStatus(validation.errors.join(' '));
      return;
    }

    try {
      this.#view.setStatus('Mengirim...');
      const token = localStorage.getItem('story_token') || '';

      await this.#model.submitStory({
        ...formData,
        token,
      });

      this.#view.setStatus('Berhasil menambah data.');
      this.#view.resetForm();

      if (this.#marker) {
        this.#map.removeLayer(this.#marker);
        this.#marker = null;
      }

      await alertSuccess('Berhasil', 'Data berhasil ditambahkan');

      // Fire a push-like notification via Service Worker message (if available)
      try {
        const reg = (await navigator.serviceWorker?.getRegistration?.()) || window.__swReg;
        if (reg && reg.active && Notification?.permission === 'granted') {
          reg.active.postMessage({
            type: 'notify',
            title: 'Story baru ditambahkan',
            body: formData?.name ? `"${formData.name}" berhasil disimpan` : 'Data berhasil ditambahkan',
            data: { url: '#/' },
          });
        }
      } catch (_) {}

      try {
        const file = formData?.photoFile;
        if (file instanceof File) {
          const dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(r.error || new Error('read file failed'));
            r.readAsDataURL(file);
          });
          const draft = {
            id: 'local-' + Date.now(),
            name: formData.name || '',
            description: formData.description || '',
            imageUrl: String(dataUrl || ''),
            lat: Number.isFinite(formData.lat) ? formData.lat : undefined,
            lng: Number.isFinite(formData.lng) ? formData.lng : undefined,
            ts: Date.now(),
          };
          try { sessionStorage.setItem('last_uploaded_story_preview', JSON.stringify(draft)); } catch (_) {}
        }
      } catch (_) {}

      window.location.hash = '#/';
    } catch (error) {
      const message = error?.message || 'Gagal mengirim data.';
      this.#view.setStatus(message);

      // If offline or network failure, queue for Background Sync via Service Worker
      const offlineLikely = !navigator.onLine || /Failed to fetch|NetworkError|TypeError/i.test(message);
      if (offlineLikely) {
        try {
          const token = localStorage.getItem('story_token') || '';
          const payload = {
            description: formData.description,
            lat: formData.lat,
            lng: formData.lng,
            token,
            photo: formData.photo instanceof File ? formData.photo : undefined,
            photoName: formData.photo instanceof File ? formData.photo.name : undefined,
          };
          const reg = (await navigator.serviceWorker?.getRegistration?.()) || window.__swReg;
          if (reg && reg.active) {
            reg.active.postMessage({ type: 'queue-add', payload });
            await alertSuccess('Disimpan Offline', 'Kirim otomatis saat online.');
            return;
          }
        } catch (_) {}
      }

      await alertError('Gagal', message);
    }
  }

  async #startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      await alertError('Kamera tidak didukung', 'Browser tidak mendukung getUserMedia.');
      return;
    }
    try {
      this.#mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (this.#videoEl) this.#videoEl.srcObject = this.#mediaStream;
      if (this.#cameraArea) this.#cameraArea.style.display = '';
      if (this.#captureBtn) this.#captureBtn.style.display = '';
      if (this.#closeBtn) this.#closeBtn.style.display = '';
      if (this.#openBtn) this.#openBtn.style.display = 'none';
      await new Promise((r) => setTimeout(r, 100));
    } catch (err) {
      const msg = err?.name === 'NotAllowedError'
        ? 'Izin kamera ditolak. Silakan izinkan akses kamera.'
        : (err?.message || 'Gagal mengakses kamera.');
      await alertError('Gagal membuka kamera', msg);
    }
  }

  #stopCamera() {
    if (this.#mediaStream) {
      try {
        this.#mediaStream.getTracks().forEach((t) => t.stop());
      } catch (_) {}
    }
    this.#mediaStream = null;
    if (this.#videoEl) this.#videoEl.srcObject = null;
    if (this.#cameraArea) this.#cameraArea.style.display = 'none';
    if (this.#captureBtn) this.#captureBtn.style.display = 'none';
    if (this.#closeBtn) this.#closeBtn.style.display = 'none';
    if (this.#openBtn) this.#openBtn.style.display = '';
  }

  async #capturePhoto() {
    if (!this.#videoEl || !this.#canvasEl) return;
    try {
      const video = this.#videoEl;
      const canvas = this.#canvasEl;
      const w = video.videoWidth || 640;
      const h = video.videoHeight || 480;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, w, h);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      if (!blob) throw new Error('Gagal mengambil gambar.');

      // Convert Blob to File and inject to file input
      const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
      const input = document.getElementById('photo');
      if (input) {
        const dt = new DataTransfer();
        dt.items.add(file);
        input.files = dt.files;
        input.dispatchEvent(new Event('change'));
      }

      // Update preview area
      const preview = document.getElementById('photo-preview');
      if (preview) {
        preview.innerHTML = '';
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = 'Preview foto';
        img.style.maxWidth = '160px';
        img.style.borderRadius = '8px';
        preview.appendChild(img);
      }

      // Close camera after capture for privacy
      this.#stopCamera();
    } catch (err) {
      await alertError('Gagal', err?.message || 'Gagal mengambil gambar.');
    }
  }
}

