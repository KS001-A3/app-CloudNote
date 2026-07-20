/**
 * ensureDemoSeed 自测（dev-seed）。
 *
 * 验证：① 空库 seed 3 条；② 有 remindAt 的种子走 scheduleReminderUseCase 排程
 * （避免 DB/闹铃 phantom，Finding A）；③ 幂等（已有数据不重 seed）；
 * ④ dev-gate（非 development 不 seed）；⑤ 错误吞（失败不抛错，返回部分）。
 *
 * 用 MockMemoRepository([]) 作空库 fake + MockAlarmService，走真实 usecase 编排
 * （非测自己的 fake）——与 scheduleReminderUseCase.test.ts 同策略。
 */
import { MockMemoRepository } from '../../data/mock/MockMemoRepository';
import { MockAlarmService } from '../../data/mock/MockAlarmService';
import { resetConfig } from '../../config';
import {
  createMemoUseCase,
  createScheduleReminderUseCase,
} from '../../domain/usecases';
import { ensureDemoSeed, SEED_DEMO_MEMOS } from '../seed';

describe('ensureDemoSeed (dev-seed)', () => {
  function makeEmptyDeps() {
    const repo = new MockMemoRepository([]); // 空库
    const alarm = new MockAlarmService();
    return {
      repo,
      alarm,
      memoUc: createMemoUseCase(repo, alarm),
      schedUc: createScheduleReminderUseCase(repo, alarm),
    };
  }

  // 防止 dev-gate 测试切换 APP_ENV 污染其他用例的 config 缓存
  afterEach(() => resetConfig());

  it('seeds 3 demo memos when repo is empty', async () => {
    const { memoUc, schedUc } = makeEmptyDeps();
    const n = await ensureDemoSeed(memoUc, schedUc);
    expect(n).toBe(SEED_DEMO_MEMOS.length);
    expect(await memoUc.getAll()).toHaveLength(SEED_DEMO_MEMOS.length);
  });

  it('schedules alarm for the seeded memo with remindAt (seed-2, no phantom)', async () => {
    const { alarm, memoUc, schedUc } = makeEmptyDeps();
    const scheduleSpy = jest.spyOn(alarm, 'schedule');

    await ensureDemoSeed(memoUc, schedUc);

    const withReminder = SEED_DEMO_MEMOS.filter((m) => m.remindAt !== null);
    expect(withReminder).toHaveLength(1);
    expect(scheduleSpy).toHaveBeenCalledWith(
      withReminder[0].id,
      withReminder[0].remindAt,
      expect.any(String),
      expect.any(String),
    );
    // DB.remindAt 与排程时间一致（无 phantom）
    const seeded = await memoUc.getById(withReminder[0].id);
    expect(seeded?.remindAt).toBe(withReminder[0].remindAt);
  });

  it('does not reseed when repo already has data (idempotent)', async () => {
    const repo = new MockMemoRepository(); // 预填 3 条
    const alarm = new MockAlarmService();
    const memoUc = createMemoUseCase(repo, alarm);
    const schedUc = createScheduleReminderUseCase(repo, alarm);
    const saveSpy = jest.spyOn(repo, 'save');

    const n = await ensureDemoSeed(memoUc, schedUc);

    expect(n).toBe(0);
    expect(saveSpy).not.toHaveBeenCalled();
    expect(await memoUc.getAll()).toHaveLength(3); // 仍是原 3 条，未追加
  });

  // 宪宪落地要点①：dev-gate——非 development 环境不 seed（生产不灌 demo 数据）
  it('does not seed in non-development env (dev-gate)', async () => {
    const prev = process.env.APP_ENV;
    process.env.APP_ENV = 'production';
    resetConfig();
    try {
      const { repo, memoUc, schedUc } = makeEmptyDeps();
      const saveSpy = jest.spyOn(repo, 'save');

      const n = await ensureDemoSeed(memoUc, schedUc);

      expect(n).toBe(0);
      expect(saveSpy).not.toHaveBeenCalled();
    } finally {
      if (prev === undefined) delete process.env.APP_ENV;
      else process.env.APP_ENV = prev;
      resetConfig();
    }
  });

  // 宪宪落地要点②：错误吞——seed 失败不抛错（不阻塞 UI），返回已 seed 部分
  it('swallows seeding errors (does not throw; returns partial count)', async () => {
    const { memoUc, schedUc } = makeEmptyDeps();
    // seed-2 是唯一调 execute（排程）的种子；让它失败
    jest.spyOn(schedUc, 'execute').mockRejectedValueOnce(new Error('schedule boom'));

    const n = await ensureDemoSeed(memoUc, schedUc);

    expect(n).toBe(1); // seed-1 已存，seed-2 排程失败中断，seed-3 未触
    expect(await memoUc.getById('seed-1')).not.toBeNull(); // seed-1 确实落地
  });
});
