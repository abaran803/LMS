import NotificationService from '#modules/notification/notification.service.js';
import { describe, expect, it, vi } from 'vitest';

describe('NotificationService', () => {
  it('sends notification', async () => {
    const channelName = 'Fake Channel';
    const fakeNotificationService = {
      channelName,
      send: vi.fn().mockResolvedValue({ id: 1 }),
    };
    const notificationService = new NotificationService({
      notificationChannels: [fakeNotificationService],
    });
    const res = await notificationService.notify({
      title: 'Testing Fake Notification Service',
    });
    expect(fakeNotificationService.send).toHaveBeenCalledOnce();
    expect(res.successes[0].channel).toEqual(channelName);
    expect(fakeNotificationService.send).toHaveBeenCalledWith({
      title: 'Testing Fake Notification Service',
    });
  });
});
