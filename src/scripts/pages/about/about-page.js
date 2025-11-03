import AboutPresenter from './Presenter';

export default class AboutPage {
  #presenter;

  constructor() {
    this.#presenter = new AboutPresenter();
  }

  async render() {
    return this.#presenter.render();
  }

  async afterRender() {
    return this.#presenter.afterRender();
  }
}
