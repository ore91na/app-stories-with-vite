import AboutModel from './Model';
import AboutView from './View';

export default class AboutPresenter {
  #model;
  #view;
  constructor() {
    this.#model = new AboutModel();
    this.#view = new AboutView();
  }

  async render() {
    return this.#view.render();
  }

  async afterRender() {
    const heading = document.querySelector('#about-heading');
    heading?.focus?.();
  }
}
