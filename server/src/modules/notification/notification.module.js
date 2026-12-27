import sharedMailService from '#common/services/mail.service.js';
import sharedLogger from '#common/utils/logger.js';
import EmailChannelService from '#modules/notification/emailChannel.service.js';
import LogChannelService from '#modules/notification/logChannel.service.js';
import NotificationService from '#modules/notification/notification.service.js';

export class NotificationModule {
  constructor({ mailService = sharedMailService, logger = sharedLogger } = {}) {
    this.emailChannelService = new EmailChannelService({ mailService });
    this.logChannelService = new LogChannelService({
      logger,
    });
    this.service = new NotificationService({
      notificationChannels: [this.emailChannelService, this.logChannelService],
    });
  }
}

export default new NotificationModule();
