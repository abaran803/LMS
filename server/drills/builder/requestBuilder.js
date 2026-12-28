export class RequestBuilder {
  #url;
  #method;
  #body;
  #timeout;

  constructor(url) {
    this.#url = url;
    this.#method = 'GET';
  }

  method(m) {
    this.#method = m;
    return this;
  }

  body(b) {
    this.#body = b;
    return this;
  }

  timeout(t) {
    this.#timeout = t;
    return this;
  }

  build() {
    return {
      url: this.#url,
      method: this.#method,
      body: this.#body,
      timeout: this.#timeout,
    };
  }
}
