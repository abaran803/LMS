export class RequestBuilder {
  #url;
  #method;
  #body;
  #timeout;
  #query;
  #header;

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
    console.log('setting method to', this.#method);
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
    if (!this.#header) {
      this.#header = {};
    }
    this.#header[key] = value;
    return this;
  }

  #checkValueExist(value) {
    return value !== null && value !== undefined;
  }

  build() {
    const res = {
      url: this.#url,
      method: this.#method,
    };
    if (this.#checkValueExist(this.#body)) {
      if (this.#method === 'GET') {
        throw new Error("GET method can't have body");
      }
      res.body = this.#body;
    }
    if (this.#checkValueExist(this.#timeout)) {
      if (this.#timeout <= 0) {
        throw new Error('Timeout must be value above 0');
      }
      res.timeout = this.#timeout;
    }
    if (this.#checkValueExist(this.#query)) {
      res.query = { ...this.#query };
    }
    if (this.#checkValueExist(this.#header)) {
      res.headers = { ...this.#header };
    }
    return res;
  }
}
