/**
 * ScheduleReminderUseCase 三步事务自测（D1 折中 + §5.1 编排顺序 +
 * Finding A 回滚 + Finding B 过去时间校验）。
 * 顺序：cancel 旧 → schedule 新 → save。
 *
 * 注：Finding A/B 的红测为自验起点，砚砚可重构为正式契约测试（Finding E）。
 */
import { MockMemoRepository } from '../../data/mock/MockMemoRepository';
import { MockAlarmService } from '../../data/mock/MockAlarmService';
import { createScheduleReminderUseCase } from '../usecases';
import {
  AlarmScheduleFailedError,
  InvalidReminderTimeError,
  MemoNotFoundError,
} from '../errors';

const FUTURE = Date.now() + 86400_000; // 明天
const FUTURE2 = Date.now() + 172800_000; // 后天

describe('ScheduleReminderUseCase', () => {
  it('schedules a new reminder and persists remindAt', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const updated = await uc.execute('mock-3', FUTURE);
    expect(updated.remindAt).toBe(FUTURE);
    const got = await repo.getById('mock-3');
    expect(got?.remindAt).toBe(FUTURE);
  });

  it('cancels old reminder before scheduling new one (mock-2 has existing remindAt)', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const cancelSpy = jest.spyOn(alarm, 'cancelByMemo');
    const scheduleSpy = jest.spyOn(alarm, 'schedule');
    await uc.execute('mock-2', FUTURE2);

    expect(cancelSpy).toHaveBeenCalledWith('mock-2');
    expect(scheduleSpy).toHaveBeenCalledWith('mock-2', FUTURE2, expect.any(String), expect.any(String));
  });

  it('clears reminder when remindAt is null (cancels old, no new schedule)', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const cancelSpy = jest.spyOn(alarm, 'cancelByMemo');
    const scheduleSpy = jest.spyOn(alarm, 'schedule');
    await uc.execute('mock-2', null);

    expect(cancelSpy).toHaveBeenCalledWith('mock-2');
    expect(scheduleSpy).not.toHaveBeenCalled();
    const got = await repo.getById('mock-2');
    expect(got?.remindAt).toBeNull();
  });

  it('does not cancel when memo had no prior reminder', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const cancelSpy = jest.spyOn(alarm, 'cancelByMemo');
    await uc.execute('mock-3', FUTURE); // mock-3 remindAt=null
    expect(cancelSpy).not.toHaveBeenCalled();
  });

  it('throws MemoNotFoundError for unknown memo', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    await expect(uc.execute('nope', FUTURE)).rejects.toThrow(MemoNotFoundError);
  });

  // Finding B: 过去时间拒绝
  it('throws InvalidReminderTimeError for past remindAt', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const past = Date.now() - 1000;
    await expect(uc.execute('mock-3', past)).rejects.toThrow(
      InvalidReminderTimeError,
    );
  });

  // Finding A: schedule 失败回滚旧提醒 + 不 save + 抛错
  it('rolls back old reminder and rethrows when schedule fails', async () => {
    const repo = new MockMemoRepository();
    const alarm = new MockAlarmService();
    const uc = createScheduleReminderUseCase(repo, alarm);

    const mock2Before = await repo.getById('mock-2');
    const oldRemindAt = mock2Before!.remindAt!; // mock-2 有未来提醒

    // 让 schedule 第1次（新值）失败；第2次（回滚旧值）走真实实现
    const scheduleSpy = jest.spyOn(alarm, 'schedule');
    scheduleSpy.mockRejectedValueOnce(new Error('schedule boom'));

    await expect(uc.execute('mock-2', FUTURE2)).rejects.toThrow(
      AlarmScheduleFailedError,
    );

    // 回滚：第2次 schedule 用旧值
    expect(scheduleSpy).toHaveBeenNthCalledWith(2, 'mock-2', oldRemindAt, expect.any(String), expect.any(String));
    // DB 未改（不 save）：remindAt 仍是旧值
    const mock2After = await repo.getById('mock-2');
    expect(mock2After!.remindAt).toBe(oldRemindAt);
  });
});
