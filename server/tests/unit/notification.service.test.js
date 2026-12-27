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
    const res = await notificationService.notify();
    expect(fakeNotificationService.send).toHaveBeenCalledOnce();
    expect(res.successes[0].channel).toEqual(channelName);
  });
});
