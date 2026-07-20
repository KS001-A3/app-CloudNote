/**
 * Mock 闹铃服务（前端并行开发用）。
 * 用 console.log 模拟，不真正触发通知；前端可验证 UI 流程与回调接线。
 */

import { AlarmService } from '../../domain/ports';

export class MockAlarmService implements AlarmService {
  private listeners = new Set<(memoId: string) => void>();
  private pending: { memoId: string } | null = null;

  async schedule(memoId: string, time: number, title: string, body?: string): Promise<string> {
    const id = `mock-notif-${memoId}-${time}`;
    console.log(
      `[MockAlarm] schedule memo=${memoId} at ${new Date(time).toISOString()} title="${title}" body="${body ?? ''}" → ${id}`,
    );
    this.pending = { memoId };
    return id;
  }

  async cancelByMemo(memoId: string): Promise<void> {
    console.log(`[MockAlarm] cancelByMemo memo=${memoId}`);
    if (this.pending?.memoId === memoId) this.pending = null;
  }

  async requestPermission(): Promise<boolean> {
    console.log('[MockAlarm] requestPermission → true (mock)');
    return true;
  }

  async ensurePermission(): Promise<boolean> {
    return true;
  }

  async getPendingResponse(): Promise<{ memoId: string } | null> {
    return this.pending;
  }

  onNotificationTap(cb: (memoId: string) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  /** 测试辅助：模拟通知点击触发（前端/测试验证回调用）。 */
  simulateTap(memoId: string): void {
    this.listeners.forEach((cb) => cb(memoId));
  }
}
