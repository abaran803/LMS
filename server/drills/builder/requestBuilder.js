export class RequestBuilder {
  #url;
  #method;
  #body;
  #timeout;
  #query;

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

  query(key, value) {
    if (!this.#query) {
      this.#query = {};
    }
    this.#query[key] = value;
    return this;
  }

  header(key, value) {
    if (!this.headers) {
      this.headers = {};
    }
    this.headers[key] = value;
    return this;
  }

  build() {
    const res = {
      url: this.#url,
      method: this.#method,
    };
    if (this.#body) {
      res.body = { ...this.#body };
    }
    if (this.#timeout) {
      res.timeout = this.#timeout;
    }
    if (this.#query) {
      // res.query = { ...this.#query };
      res.query = this.#query;
    }
    if (this.headers) {
      // res.header = { ...this.headers };
      res.header = this.headers;
    }
    return JSON.parse(JSON.stringify(res, null, 2));
  }
}
