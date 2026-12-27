import { MailService } from '#common/services/mail.service.js';

export default class EmailChannelService {
  #mailService;
  constructor({ mailService = new MailService() }) {
    this.#mailService = mailService;
  }

  async send(message) {
    try {
      const messageResponse = await this.#mailService.send({
        from: message.sender.email,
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
