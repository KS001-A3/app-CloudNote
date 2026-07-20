/**
 * CloudNote domain ports — 依赖倒置接口层，UI/usecase 依赖接口，实现由 DI 注入。
 * 零 Expo/RN 依赖（共识 C7）。来源：v1.1 §4.3 / §5.1 / §6.2 / §6.3。
 *
 * 依赖规则（§7）：UI(screens/components/store) → domain(ports/usecases) ← data/integrations(实现)。
 * 接口分层保留（换实现不换契约），但不塞 sync()/pullSince() 等同步方法（YAGNI，C3）。
 */

import { Memo, MemoListOptions, Weather } from './models';

/** 备忘持久化口子。实现在 data/sqlite 或 data/mock。 */
export interface MemoRepository {
  getAll(opts?: MemoListOptions): Promise<Memo[]>;
  getById(id: string): Promise<Memo | null>;
  save(memo: Memo): Promise<void>;
  delete(id: string): Promise<void>;
  getByRemindRange(from: number, to: number): Promise<Memo[]>;
}

/**
 * 闹铃/通知口子（V1.0 唯一实现的集成）。实现在 integrations/alarm 或 data/mock。
 * 只做原子操作；联动编排（改 remindAt→cancel→schedule→save）在 ScheduleReminderUseCase（§5.1 D5）。
 * notificationId 不上浮 domain（cancelByMemo 内部用 getScheduledNotificationsAsync 查找取消）。
 */
export interface AlarmService {
  /** 调度提醒通知。title/body 由 usecase 从 memo 传入（宪宪 OQ1：满足 §5.2 标题=备忘标题/正文摘要）。 */
  schedule(memoId: string, time: number, title: string, body?: string): Promise<string>;
  cancelByMemo(memoId: string): Promise<void>;
  requestPermission(): Promise<boolean>;
  ensurePermission(): Promise<boolean>;
  /** 冷启动取待处理通知响应（D3）。 */
  getPendingResponse(): Promise<{ memoId: string } | null>;
  /** 运行时监听通知点击，返回 unsubscribe（D3）。 */
  onNotificationTap(cb: (memoId: string) => void): () => void;
}

/**
 * 天气口子（V1.0 仅骨架，NOT IMPLEMENTED）。
 * 无状态数据源，不碰持久化（§6.2 D5）：手动填→WeatherService 返回→存 Memo.weather→Repository.save。
 */
export interface WeatherService {
  getWeather(opts?: { date?: number; location?: string }): Promise<Weather | null>;
  promptManualInput(): Promise<Weather | null>;
}

/**
 * 日历口子（V1.0 仅骨架，NOT IMPLEMENTED）。
 * 单向导出语义：导出后脱钩，备忘改不同步日历（§6.3）。
 */
export interface CalendarService {
  exportToCalendar(memo: Memo): Promise<string>; // 返回 eventId
  cancelEvent(eventId: string): Promise<void>;
}
