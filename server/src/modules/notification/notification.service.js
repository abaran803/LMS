export default class NotificationService {
  constructor({ notificationChannels = [] }) {
    this.notificationChannels = notificationChannels;
  }

  async notify(message) {
    const errors = [];
    const successes = [];
    for (let i = 0; i < this.notificationChannels.length; i++) {
      try {
        const sentResp = await this.notificationChannels[i].send(message);
        successes.push({
          message: `Operation success using ${this.notificationChannels[i].channelName}`,
          sentResp,
        });
      } catch (err) {
        errors.push({
          message: `Operation failed while using ${this.notificationChannels[i].channelName}`,
          err,
        });
      }
    }
    return { successes, errors };
  }
}
