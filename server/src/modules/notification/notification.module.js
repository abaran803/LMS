import { MailService } from '#common/services/mail.service.js';
import LogMailProvider from '#common/services/mailProviders/log.provider.js';
import NotificationService from '#modules/notification/notification.service.js';

// Use (new NotificationModule()).service.notify(message) to send message
// from all possible notification channels
export default class NotificationModule {
  constructor() {
    this.mailService = new MailService();
    this.logService = new LogMailProvider();
    this.service = new NotificationService({
      notificationChannels: [this.mailService, this.logService],
    });
  }
}
