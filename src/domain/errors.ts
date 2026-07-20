/**
 * CloudNote domain typed 异常（§6.1 D5）。
 * usecase catch 后转领域错误给 UI；不用返回值（null/false）表示错误（会丢失原因）。
 */

/** 通知权限被拒。 */
export class AlarmPermissionDeniedError extends Error {
  constructor(message?: string) {
    super(message ?? 'Notification permission denied');
    this.name = 'AlarmPermissionDeniedError';
    Object.setPrototypeOf(this, AlarmPermissionDeniedError.prototype);
  }
}

/** 闹铃调度失败。 */
export class AlarmScheduleFailedError extends Error {
  constructor(message?: string) {
    super(message ?? 'Failed to schedule alarm notification');
    this.name = 'AlarmScheduleFailedError';
    Object.setPrototypeOf(this, AlarmScheduleFailedError.prototype);
  }
}

/** 备忘不存在（usecase 操作时找不到目标）。 */
export class MemoNotFoundError extends Error {
  readonly memoId: string;
  constructor(memoId: string) {
    super(`Memo not found: ${memoId}`);
    this.name = 'MemoNotFoundError';
    this.memoId = memoId;
    Object.setPrototypeOf(this, MemoNotFoundError.prototype);
  }
}

/** 提醒时间无效（过去时间）。Finding B：remindAt 必须在未来。 */
export class InvalidReminderTimeError extends Error {
  readonly remindAt: number;
  constructor(remindAt: number) {
    super(`Reminder time must be in the future, got: ${remindAt}`);
    this.name = 'InvalidReminderTimeError';
    this.remindAt = remindAt;
    Object.setPrototypeOf(this, InvalidReminderTimeError.prototype);
  }
}
