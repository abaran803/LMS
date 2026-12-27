import { MailService } from '#common/services/mail.service.js';

export default class EmailChannelService {
  #mailService;
  constructor({ mailService = new MailService() }) {
    this.#mailService = mailService;
    this.channelName = 'Email';
  }

  async send(message) {
    try {
      const messageResponse = await this.#mailService.send({
        to: message.receiver.email,
        subject: message.title,
        text: message.body,
        html: message.html,
      });
      return { message: 'Email Sent Successfully', messageResponse };
    } catch (err) {
      throw new Error('Email sending failed', { cause: err });
    }
  }
}
