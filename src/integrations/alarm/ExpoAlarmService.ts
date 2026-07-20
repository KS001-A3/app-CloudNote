/**
 * AlarmService 的 expo-notifications 实现（v1.1 §5 唯一实现的集成 / §5.1 接口）。
 * 只做原子操作；联动编排（cancel 旧 → schedule 新 → save）在 ScheduleReminderUseCase。
 *
 * 通知内容：schedule(memoId, time, title, body?) —— title/body 由 ScheduleReminderUseCase
 *   从 memo.title/content 传入（宪宪 OQ1：扩 port 满足 §5.2"标题=备忘标题/正文=内容摘要"）。
 *   AlarmService 保持原子，不依赖 repo。
 *
 * notificationId 不上浮 domain：cancelByMemo 内部用 getAllScheduledNotificationsAsync
 * 按 content.data.memoId 过滤后 cancelScheduledNotificationAsync（§5.1）。
 */
import * as Notifications from 'expo-notifications';
import type { AlarmService } from '../../domain/ports';
import { AlarmPermissionDeniedError, AlarmScheduleFailedError } from '../../domain/errors';

const CHANNEL_ID = 'memo-reminders';

// 前台行为：提醒触发时即使 app 在前台也展示 banner（§5.2 HIGH channel 体验）。
// 模块加载即注册（expo 惯例，幂等）。测试 mock expo-notifications，此处为 no-op。
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** 从通知 content.data 取 memoId（非字符串/缺失返回 null）。 */
function memoIdOfContent(
  content: { data?: Record<string, unknown> } | null | undefined,
): string | null {
  const id = content?.data?.memoId;
  return typeof id === 'string' ? id : null;
}

export class ExpoAlarmService implements AlarmService {
  private channelReady = false;

  async requestPermission(): Promise<boolean> {
    const settings = await Notifications.requestPermissionsAsync();
    return settings.granted === true;
  }

  async ensurePermission(): Promise<boolean> {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted === true;
  }

  async schedule(memoId: string, time: number, title: string, body?: string): Promise<string> {
    const ok = await this.ensurePermission();
    if (!ok) throw new AlarmPermissionDeniedError();
    await this.ensureChannel();
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body: body ?? '点击查看备忘详情',
          data: { memoId },
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(time),
        },
      });
      return id;
    } catch (e) {
      throw new AlarmScheduleFailedError(
        e instanceof Error ? e.message : undefined,
      );
    }
  }

  async cancelByMemo(memoId: string): Promise<void> {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    const toCancel = all.filter((n) => memoIdOfContent(n.content) === memoId);
    await Promise.all(
      toCancel.map((n) =>
        Notifications.cancelScheduledNotificationAsync(n.identifier),
      ),
    );
  }

  async getPendingResponse(): Promise<{ memoId: string } | null> {
    const resp = await Notifications.getLastNotificationResponseAsync();
    if (!resp) return null;
    const memoId = memoIdOfContent(resp.notification.request.content);
    return memoId ? { memoId } : null;
  }

  onNotificationTap(cb: (memoId: string) => void): () => void {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const memoId = memoIdOfContent(response.notification.request.content);
        if (memoId) cb(memoId);
      },
    );
    return () => subscription.remove();
  }

  /** 确保 Android 通知 channel 存在（HIGH：锁屏横幅+弹出，§5.2）。幂等。iOS 为 no-op。 */
  private async ensureChannel(): Promise<void> {
    if (this.channelReady) return;
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: '备忘提醒',
      importance: Notifications.AndroidImportance.HIGH,
      enableVibrate: true,
      showBadge: true,
    });
    this.channelReady = true;
  }
}
