import sharedLogger from '#common/utils/logger.js';

export default class LogChannelService {
  #logger;

  constructor({ logger = sharedLogger }) {
    this.#logger = logger;
  }

  async send(message) {
    try {
      const loggerResponse = await this.#logger.info({
        sender: message.sender.email,
        receiver: message.receiver.email,
        title: message.title,
        body: message.body,
      });
      return { message: 'Email logged Successfully', loggerResponse };
    } catch (err) {
      throw new Error('Logging Failed', { cause: err });
    }
  }
}
