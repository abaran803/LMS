import { MailService } from '#common/services/mail.service.js';

export default class EmailChannelService {
  #mailService;
  constructor() {
    this.#mailService = new MailService();
  }

  async send(message) {
    try {
      const messageResponse = await this.#mailService.send({ ...message, from: message.from });
      return messageResponse;
    } catch (err) {
      throw new Error('Email sending failed', { cause: err });
    }
  }
}
