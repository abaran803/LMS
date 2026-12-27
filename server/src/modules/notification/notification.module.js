import { MailService } from '#common/services/mail.service.js';
import logger from '#common/utils/logger.js';
import EmailChannelService from '#modules/notification/emailChannel.service.js';
import LogChannelService from '#modules/notification/logChannel.service.js';
import NotificationService from '#modules/notification/notification.service.js';

// Use (new NotificationModule()).service.notify(message) to send message
// from all possible notification channels
export default class NotificationModule {
  constructor() {
    this.emailChannelService = new EmailChannelService({ mailService: new MailService() });
    this.logChhannelService = new LogChannelService({
      logger,
    });
    this.service = new NotificationService({
      notificationChannels: [this.emailChannelService, this.logChhannelService],
    });
  }
}
