/**
 * 提醒编排用例（D1 折中：从 memoUseCase 单独抽出，单一职责）。
 *
 * 三步事务（§5.1 D5）：取消旧提醒 → 建新提醒 → 持久化。
 * 顺序：cancel 旧 → schedule 新 → save（cancel-first：cancelByMemo 按 memoId
 * 取消该 memo 全部通知，若先 schedule 新再 cancelByMemo 会误杀新提醒）。
 *
 * Finding A（事务一致性）：schedule 失败时回滚——恢复旧提醒（尽力）、不 save
 * （DB 保持旧值）、抛 AlarmScheduleFailedError。避免"DB 显示有提醒但闹铃已取消"。
 * Finding B（过去时间）：remindAt 必须 > now，否则抛 InvalidReminderTimeError。
 */

import { Memo } from '../models';
import { AlarmService, MemoRepository } from '../ports';
import {
  AlarmScheduleFailedError,
  InvalidReminderTimeError,
  MemoNotFoundError,
} from '../errors';

/** 通知正文摘要：内容前两行（§5.2"正文=内容前两行摘要"），超长截断。memo 语义由 usecase 派生，AlarmService 不做。 */
function summarizeBody(content: string): string {
  const lines = content
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  const body = lines.slice(0, 2).join('\n');
  return body.length > 120 ? `${body.slice(0, 120)}…` : body;
}

export interface ScheduleReminderUseCase {
  /** 设置/清除备忘提醒。remindAt=null 表示清除提醒。 */
  execute(memoId: string, remindAt: number | null): Promise<Memo>;
}

export function createScheduleReminderUseCase(
  repo: MemoRepository,
  alarm: AlarmService,
): ScheduleReminderUseCase {
  return {
    async execute(memoId: string, remindAt: number | null): Promise<Memo> {
      const memo = await repo.getById(memoId);
      if (!memo) throw new MemoNotFoundError(memoId);

      // Finding B: 过去时间校验（remindAt=null 表示清除提醒，不校验）
      if (remindAt !== null && remindAt <= Date.now()) {
        throw new InvalidReminderTimeError(remindAt);
      }

      const oldRemindAt = memo.remindAt;

      // 1. 取消旧提醒（如果之前有）
      if (oldRemindAt !== null) {
        await alarm.cancelByMemo(memoId);
      }

      // 2. 建新提醒（如果新值非空）；失败则回滚旧提醒（Finding A）
      // title/body 从 memo 取（宪宪 OQ1：满足 §5.2 通知标题=备忘标题/正文摘要）
      const title = memo.title;
      const body = summarizeBody(memo.content);
      if (remindAt !== null) {
        try {
          await alarm.schedule(memoId, remindAt, title, body);
        } catch {
          // 回滚：恢复旧提醒（尽力而为），不 save，抛错让 UI 知道
          if (oldRemindAt !== null) {
            await alarm.schedule(memoId, oldRemindAt, title, body).catch(() => {
              // 回滚也失败：旧提醒丢失，但仍不 save（DB 保持旧值）
            });
          }
          throw new AlarmScheduleFailedError(
            `Failed to schedule reminder for memo ${memoId} at ${remindAt}`,
          );
        }
      }

      // 3. 持久化（alarm 操作都成功才 save）
      const updated: Memo = {
        ...memo,
        remindAt,
        updatedAt: Date.now(),
      };
      await repo.save(updated);
      return updated;
    },
  };
}
