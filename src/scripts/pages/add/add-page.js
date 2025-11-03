/**
 * AddPage - MVP Pattern Implementation
 * Facade untuk AddPresenter yang menyediakan interface untuk routing
 */
import AddPresenter from './Presenter';

export default class AddPage {
  #presenter;

  constructor() {
    this.#presenter = new AddPresenter();
  }

  async render() {
    return this.#presenter.render();
  }

  async afterRender() {
    return this.#presenter.afterRender();
  }
}
