import LoginPresenter from './Presenter';

export default class LoginPage {
  #presenter;

  constructor() {
    this.#presenter = new LoginPresenter();
  }

  async render() {
    return this.#presenter.render();
  }

  async afterRender() {
    return this.#presenter.afterRender();
  }
}
