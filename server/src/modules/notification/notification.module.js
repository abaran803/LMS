import EmailChannelService from '#modules/notification/emailChannel.service.js';
import LogChannelService from '#modules/notification/logChannel.service.js';
import NotificationService from '#modules/notification/notification.service.js';

// Use (new NotificationModule()).service.notify(message) to send message
// from all possible notification channels
export default class NotificationModule {
  constructor() {
    this.emailChannelService = new EmailChannelService();
    this.logChhannelService = new LogChannelService();
    this.service = new NotificationService({
      notificationChannels: [this.emailChannelService, this.logChhannelService],
    });
  }
}
