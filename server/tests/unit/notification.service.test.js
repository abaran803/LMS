import NotificationService from '#modules/notification/notification.service.js';
import { describe, expect, it, vi } from 'vitest';

describe('NotificationService', () => {
  it('sends notification', () => {
    const channelName = 'Fake Channel';
    const fakeNotificationService = {
      channel: channelName,
      send: vi.fn().mockResolvedValue({ id: 1 }),
    };
    const notificationService = new NotificationService({
      notificationChannels: [fakeNotificationService],
    });
    notificationService.notify();
    expect(fakeNotificationService.send).toHaveBeenCalledOnce();
    expect(fakeNotificationService.channel).toEqual(channelName);
  });
});
