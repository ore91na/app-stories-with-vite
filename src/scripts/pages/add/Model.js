import { addData } from '../../data/api';

/**
 * Model - Data Layer untuk Add Page
 * Bertanggung jawab untuk submit data
 */
export default class AddModel {
  /**
   * Submit data story ke API
   * @param {Object} data - Story data (name, description, photoFile, lat, lng, token)
   * @returns {Promise<Object>} Response dari API
   */
  async submitStory(data) {
    try {
      return await addData(data);
    } catch (error) {
      console.error('AddModel.submitStory error:', error);
      throw error;
    }
  }

  /**
   * Validate form data
   * @param {Object} data - Form data
   * @returns {Object} Validation result {isValid, errors}
   */
  validateFormData(data) {
    const errors = [];

    if (!data.name || data.name.trim().length === 0) {
      errors.push('Nama wajib diisi.');
    }

    if (!data.description || data.description.trim().length === 0) {
      errors.push('Deskripsi wajib diisi.');
    }

    if (Number.isNaN(data.lat) || Number.isNaN(data.lng)) {
      errors.push('Silakan pilih lokasi pada peta.');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

