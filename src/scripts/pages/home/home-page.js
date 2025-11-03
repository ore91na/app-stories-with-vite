/**
 * HomePage - MVP Pattern Implementation
 * Facade untuk HomePresenter yang menyediakan interface untuk routing
 */
import HomePresenter from './Presenter';

export default class HomePage {
  #presenter;

  constructor() {
    this.#presenter = new HomePresenter();
  }

  async render() {
    return this.#presenter.render();
  }

  async afterRender() {
    return this.#presenter.afterRender();
  }
}
