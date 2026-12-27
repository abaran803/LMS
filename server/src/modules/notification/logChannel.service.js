import sharedLogger from '#common/utils/logger.js';

export default class LogChannelService {
  #logger;

  constructor({ logger = sharedLogger }) {
    this.#logger = logger;
    this.channelName = 'Log';
  }

  async send(message) {
    try {
      const loggerResponse = await this.#logger.info({
        receiver: message.receiver.email,
        title: message.title,
        body: message.body,
      });
      return loggerResponse;
    } catch (err) {
      throw new Error('Failed', { cause: err });
    }
  }
}
