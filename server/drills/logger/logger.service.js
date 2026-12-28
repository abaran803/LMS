export class LoggerService {
  constructor({ loggerChannels = [] }) {
    this.loggerChannels = loggerChannels;
  }
  #print({ level, text }) {
    for (let i = 0; i < this.loggerChannels.length; i++) {
      this.loggerChannels[i].show({
        level,
        text,
        time: Date.now(),
      });
    }
  }
  info(text) {
    this.#print({ text, level: 'info' });
  }
  warning(text) {
    this.#print({ text, level: 'warning' });
  }
  error(text) {
    this.#print({ text, level: 'error' });
  }
  success(text) {
    this.#print({ text, level: 'success' });
  }
  abc(text) {
    this.#print({ text, level: 'abc' });
  }
}
