import { getData } from '../../data/api';

/**
 * Model - Data Layer
 * Bertanggung jawab untuk fetching data
 */
export default class HomeModel {
  #cityCache = new Map();

  /**
   * Mengambil data stories dari API
   * @returns {Promise<Array>} Array of stories
   */
  async fetchStories() {
    try {
      const data = await getData();
      return data;
    } catch (error) {
      console.error('HomeModel.fetchStories error:', error);
      throw error;
    }
  }

  /**
   * Fetch city name dari coordinates menggunakan Nominatim
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {Promise<string|null>} City name or null
   */
  async fetchCity(lat, lng) {
    const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    
    // Check cache first
    if (this.#cityCache.has(key)) {
      return this.#cityCache.get(key);
    }

    try {
      // Use dev proxy in development, direct Nominatim in production
      const base = (import.meta?.env && import.meta.env.DEV) ? '/nominatim' : 'https://nominatim.openstreetmap.org';
      const url = `${base}/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=10`;
      const resp = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      
      if (!resp.ok) return null;
      
      const data = await resp.json();
      const city = data?.address?.city || data?.address?.town || data?.address?.village || data?.address?.county || null;
      
      // Cache the result
      this.#cityCache.set(key, city);
      return city;
    } catch (error) {
      console.error('HomeModel.fetchCity error:', error);
      return null;
    }
  }

  /**
   * Filter stories berdasarkan query
   * @param {Array} stories - Array of stories
   * @param {string} query - Search query
   * @returns {Array} Filtered stories
   */
  filterStories(stories, query) {
    if (!query) return stories;
    
    const lowerQuery = query.toLowerCase();
    return stories.filter((story) =>
      [story?.name || '', story?.description || '', story?.city || ''].some((v) =>
        String(v).toLowerCase().includes(lowerQuery)
      )
    );
  }

  /**
   * Sort stories by field and order
   * @param {Array} stories
   * @param {'name'|'city'} by
   * @param {'asc'|'desc'} order
   */
  sortStories(stories, by = 'name', order = 'asc') {
    const arr = [...stories];
    const get = (s) => String((by === 'city' ? s.city : s.name) || '').toLowerCase();
    arr.sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      if (va < vb) return order === 'asc' ? -1 : 1;
      if (va > vb) return order === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }

  /**
   * Sort stories by time using createdAt (fallbacks supported)
   * @param {Array} stories
   * @param {'asc'|'desc'} order
   */
  sortByTime(stories, order = 'desc') {
    const arr = [...stories];
    const getTs = (s) => {
      const v = s.createdAt || s.created_at || s.date || s.updatedAt || s.updated_at;
      const t = v ? Date.parse(v) : NaN;
      return Number.isNaN(t) ? 0 : t;
    };
    arr.sort((a, b) => {
      const ta = getTs(a);
      const tb = getTs(b);
      if (ta < tb) return order === 'asc' ? -1 : 1;
      if (ta > tb) return order === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }
}

