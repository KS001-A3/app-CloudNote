/**
 * ScheduleReminderUseCase 边界补充（砚砚补 Finding A/B 未覆盖分支）。
 *
 * 金哥自验测覆盖了：schedule 成功 / cancel 旧 / 清除(null) / 无旧提醒不 cancel /
 * MemoNotFound / 过去时间拒绝 / schedule 失败回滚(恢复成功)。
 *
 * 这里补三个分支：
 * ① schedule 失败 + 无旧提醒：不回滚，抛错，DB 未改（remindAt 仍 null）
 * ② schedule 失败 + 恢复旧提醒也失败：仍抛错，DB 保持旧值（恢复失败分支）
 * ③ 过去时间校验在 cancel 之前：拒绝时不破坏现有提醒
 */
import { MockMemoRepository } from '../../data/mock/MockMemoRepository';
import { MockAlarmService } from '../../data/mock/MockAlarmService';
import { createScheduleReminderUseCase } from '../usecases';
import { AlarmScheduleFailedError } from '../errors';

const FUTURE = Date.now() + 86400_000; // 明天
const FUTURE2 = Date.now() + 172800_000; // 后天

describe('ScheduleReminderUseCase 边界（Finding A/B 补充）', () => {
  it('schedule 失败且无旧提醒：不回滚，抛错，DB remindAt 仍为 null', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    // mock-3 无旧提醒（remindAt=null）
    const scheduleSpy = jest.spyOn(alarm, 'schedule');
    scheduleSpy.mockRejectedValue(new Error('schedule boom'));

    await expect(uc.execute('mock-3', FUTURE)).rejects.toThrow(
      AlarmScheduleFailedError,
    );
    const got = await repo.getById('mock-3');
    expect(got?.remindAt).toBeNull(); // DB 未改
    // 无旧提醒 → 不应有回滚 schedule，schedule 只被调 1 次
    expect(scheduleSpy).toHaveBeenCalledTimes(1);
  });

  it('schedule 失败且恢复旧提醒也失败：仍抛错，DB 保持旧值', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const mock2Before = await repo.getById('mock-2');
    const oldRemindAt = mock2Before!.remindAt!; // mock-2 有未来提醒

    // schedule 永久失败（新值 + 回滚旧值都失败）
    const scheduleSpy = jest.spyOn(alarm, 'schedule');
    scheduleSpy.mockRejectedValue(new Error('schedule boom'));

    await expect(uc.execute('mock-2', FUTURE2)).rejects.toThrow(
      AlarmScheduleFailedError,
    );
    // DB 保持旧值（不 save）
    const mock2After = await repo.getById('mock-2');
    expect(mock2After!.remindAt).toBe(oldRemindAt);
    // 新值 + 回滚旧值 = 2 次调用
    expect(scheduleSpy).toHaveBeenCalledTimes(2);
  });

  it('过去时间校验在 cancel 之前执行（不破坏现有提醒）', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const cancelSpy = jest.spyOn(alarm, 'cancelByMemo');
    const past = Date.now() - 1000;
    // mock-2 有旧提醒，但传过去时间应在校验阶段拒绝，不触达 cancel
    await expect(uc.execute('mock-2', past)).rejects.toThrow();
    expect(cancelSpy).not.toHaveBeenCalled();
    // DB 未改，旧提醒仍在
    const got = await repo.getById('mock-2');
    expect(got?.remindAt).not.toBeNull();
  });
});
