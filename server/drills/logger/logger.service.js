export class LoggerService {
  constructor({ loggerChannels = [] }) {
    this.loggerChannels = loggerChannels;
  }
  #print({ level, text }) {
    const success = [];
    const fail = [];
    for (let i = 0; i < this.loggerChannels.length; i++) {
      try {
        this.loggerChannels[i].show({
          level,
          text,
          time: Date.now(),
        });
        success.push({
          msg: `Logger successfully using ${this.loggerChannels[i].channel} channel`,
        });
      } catch (error) {
        fail.push({
          msg: `Logging failed using ${this.loggerChannels[i].channel} channel`,
          error: {
            message: error.message,
            cause: error.cause,
          },
        });
      }
    }
    return { success, fail };
  }
  info(text) {
    return this.#print({ text, level: 'info' });
  }
  warning(text) {
    return this.#print({ text, level: 'warning' });
  }
  error(text) {
    return this.#print({ text, level: 'error' });
  }
  success(text) {
    return this.#print({ text, level: 'success' });
  }
  abc(text) {
    return this.#print({ text, level: 'abc' });
  }
}
