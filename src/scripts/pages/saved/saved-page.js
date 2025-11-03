import SavedPresenter from './Presenter';

export default class SavedPage {
  constructor() {
    this.presenter = new SavedPresenter();
  }
  async render() {
    return this.presenter.render();
  }
  async afterRender() {
    await this.presenter.afterRender();
  }
}
