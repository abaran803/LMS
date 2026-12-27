import sharedLogger from '#common/utils/logger.js';

export default class LogChannelService {
  #logger;

  constructor() {
    this.#logger = sharedLogger;
  }

  async send(message) {
    try {
      const loggerResponse = await this.#logger.send(JSON.stringify(message, null, 2));
      return loggerResponse;
    } catch (err) {
      throw new Error('Logging Failed', { cause: err });
    }
  }
}
