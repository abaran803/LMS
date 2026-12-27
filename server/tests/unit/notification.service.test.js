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

  it('sends notification tthrough multiple channels', async () => {
    const fakeChannel1 = {
      channelName: 'Fake Channel 1',
      send: vi.fn().mockRejectedValue(new Error('Unable to send message')),
    };
    const fakeChannel2 = {
      channelName: 'Fake Channel 2',
      send: vi.fn().mockResolvedValue({ id: 5 }),
    };
    const notificationService = new NotificationService({
      notificationChannels: [fakeChannel1, fakeChannel2],
    });
    const res = await notificationService.notify({
      to: 'test@example.com',
      title: 'Test Message',
      body: 'This is a testing message',
    });
    await expect(fakeChannel1.send).rejects.toThrow();
    expect(fakeChannel1.send).toHaveBeenCalled();
    expect(res.errors[0].channel).toEqual('Fake Channel 1');
    expect(res.successes[0].channel).toEqual('Fake Channel 2');
  });
});
