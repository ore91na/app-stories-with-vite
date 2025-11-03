import { login, register } from '../../data/api';

export default class LoginModel {
  async login(payload) {
    return login(payload);
  }
  async register(payload) {
    return register(payload);
  }
}
