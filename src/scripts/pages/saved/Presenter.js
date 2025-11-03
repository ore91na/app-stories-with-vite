import SavedView from './View';
import { getAllStories as idbGetAll, deleteStory as idbDelete } from '../../utils/idb';

export default class SavedPresenter {
  #view;

  constructor() {
    this.#view = new SavedView();
  }

  async render() {
    return this.#view.render();
  }

  async afterRender() {
    await this.#refresh();
    const list = document.querySelector('#saved-list');
    if (!list) return;
    list.addEventListener('click', async (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const id = target.getAttribute('data-id');
      if (!id) return;
      if (target.classList.contains('delete-btn')) {
        await idbDelete(String(id));
        await this.#refresh();
      }
      if (target.classList.contains('open-btn')) {
        // navigate to home and focus marker using hash param
        window.location.hash = '#/?focus=' + encodeURIComponent(String(id));
      }
    });
  }

  async #refresh() {
    const items = await idbGetAll();
    this.#view.renderList(items);
  }
}
