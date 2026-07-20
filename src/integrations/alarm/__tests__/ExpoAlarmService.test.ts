/**
 * ExpoAlarmService 单测（mock expo-notifications）。
 * 验证服务自身的编排逻辑：cancelByMemo 按 memoId 过滤、schedule 内容/trigger/权限、
 * getPendingResponse 映射、onNotificationTap 接线与退订、typed 异常。
 * 真机准时性/漏触发/重启（§5.4 / §13）属砚砚真机测试方案，不在此单测范围。
 */
import * as Notifications from 'expo-notifications';
import { ExpoAlarmService } from '../ExpoAlarmService';
import { AlarmPermissionDeniedError, AlarmScheduleFailedError } from '../../../domain/errors';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  AndroidImportance: { HIGH: 6 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const FUTURE = Date.now() + 86400_000;

function mockFn(fn: unknown) {
  return fn as jest.Mock;
}

describe('ExpoAlarmService', () => {
  let service: ExpoAlarmService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFn(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true });
    mockFn(Notifications.requestPermissionsAsync).mockResolvedValue({ granted: true });
    mockFn(Notifications.setNotificationChannelAsync).mockResolvedValue(null);
    mockFn(Notifications.scheduleNotificationAsync).mockResolvedValue('notif-id');
    mockFn(Notifications.cancelScheduledNotificationAsync).mockResolvedValue(undefined);
    mockFn(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([]);
    mockFn(Notifications.getLastNotificationResponseAsync).mockResolvedValue(null);
    mockFn(Notifications.addNotificationResponseReceivedListener).mockReturnValue({
      remove: jest.fn(),
    });
    service = new ExpoAlarmService();
  });

  describe('schedule', () => {
    it('权限通过时调度通知，content.data 带 memoId，trigger 为 DATE', async () => {
      const id = await service.schedule('m1', FUTURE, '提醒标题', '正文摘要');
      expect(id).toBe('notif-id');
      expect(mockFn(Notifications.scheduleNotificationAsync)).toHaveBeenCalledTimes(1);
      const arg = mockFn(Notifications.scheduleNotificationAsync).mock.calls[0][0];
      expect(arg.content.data.memoId).toBe('m1');
      expect(arg.content.title).toBe('提醒标题');
      expect(arg.content.body).toBe('正文摘要');
      expect(arg.trigger.type).toBe('date');
      expect(arg.trigger.date.getTime()).toBe(FUTURE);
      // 先建 channel
      expect(mockFn(Notifications.setNotificationChannelAsync)).toHaveBeenCalledWith(
        'memo-reminders',
        expect.objectContaining({ importance: 6 }),
      );
    });

    it('channel 只建一次（幂等）', async () => {
      await service.schedule('m1', FUTURE, '提醒标题', '正文摘要');
      await service.schedule('m2', FUTURE + 1000, '提醒标题');
      expect(mockFn(Notifications.setNotificationChannelAsync)).toHaveBeenCalledTimes(1);
    });

    it('权限拒绝抛 AlarmPermissionDeniedError，不调度', async () => {
      mockFn(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false });
      mockFn(Notifications.requestPermissionsAsync).mockResolvedValue({ granted: false });
      await expect(service.schedule('m1', FUTURE, '提醒标题', '正文摘要')).rejects.toThrow(
        AlarmPermissionDeniedError,
      );
      expect(mockFn(Notifications.scheduleNotificationAsync)).not.toHaveBeenCalled();
    });

    it('ensurePermission 已授权时不再 request', async () => {
      mockFn(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true });
      await service.schedule('m1', FUTURE, '提醒标题', '正文摘要');
      expect(mockFn(Notifications.requestPermissionsAsync)).not.toHaveBeenCalled();
    });

    it('scheduleNotificationAsync 抛错时转 AlarmScheduleFailedError', async () => {
      mockFn(Notifications.scheduleNotificationAsync).mockRejectedValue(new Error('boom'));
      await expect(service.schedule('m1', FUTURE, '提醒标题', '正文摘要')).rejects.toThrow(
        AlarmScheduleFailedError,
      );
    });
  });

  describe('cancelByMemo', () => {
    it('只取消该 memoId 的通知，不动其它', async () => {
      mockFn(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([
        { identifier: 'a', content: { data: { memoId: 'm1' } } },
        { identifier: 'b', content: { data: { memoId: 'm1' } } },
        { identifier: 'c', content: { data: { memoId: 'm2' } } },
        { identifier: 'd', content: { data: {} } },
      ]);
      await service.cancelByMemo('m1');
      expect(mockFn(Notifications.cancelScheduledNotificationAsync)).toHaveBeenCalledTimes(2);
      const ids = mockFn(Notifications.cancelScheduledNotificationAsync).mock.calls.map(
        (c) => c[0],
      );
      expect(ids).toEqual(['a', 'b']);
    });

    it('无匹配时不取消（幂等）', async () => {
      mockFn(Notifications.getAllScheduledNotificationsAsync).mockResolvedValue([
        { identifier: 'x', content: { data: { memoId: 'm9' } } },
      ]);
      await service.cancelByMemo('m1');
      expect(mockFn(Notifications.cancelScheduledNotificationAsync)).not.toHaveBeenCalled();
    });
  });

  describe('getPendingResponse', () => {
    it('无响应返回 null', async () => {
      expect(await service.getPendingResponse()).toBeNull();
    });

    it('响应带 memoId 返回 {memoId}', async () => {
      mockFn(Notifications.getLastNotificationResponseAsync).mockResolvedValue({
        notification: { request: { content: { data: { memoId: 'm7' } } } },
      });
      expect(await service.getPendingResponse()).toEqual({ memoId: 'm7' });
    });

    it('响应无 memoId 返回 null（非备忘通知）', async () => {
      mockFn(Notifications.getLastNotificationResponseAsync).mockResolvedValue({
        notification: { request: { content: { data: {} } } },
      });
      expect(await service.getPendingResponse()).toBeNull();
    });
  });

  describe('onNotificationTap', () => {
    it('注册监听；响应带 memoId 时回调；返回退订函数移除订阅', () => {
      const remove = jest.fn();
      let registered: ((r: any) => void) | null = null;
      mockFn(Notifications.addNotificationResponseReceivedListener).mockImplementation(
        (cb: any) => {
          registered = cb;
          return { remove };
        },
      );

      const cb = jest.fn();
      const unsubscribe = service.onNotificationTap(cb);

      // 触发带 memoId 的响应
      registered!({ notification: { request: { content: { data: { memoId: 'm3' } } } } });
      expect(cb).toHaveBeenCalledWith('m3');

      // 无 memoId 的响应不回调
      cb.mockClear();
      registered!({ notification: { request: { content: { data: {} } } } });
      expect(cb).not.toHaveBeenCalled();

      unsubscribe();
      expect(remove).toHaveBeenCalled();
    });
  });
});
